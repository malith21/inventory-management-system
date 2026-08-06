const { app, BrowserWindow, ipcMain, Menu } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');

const { initDatabase, getCustomers, createCustomer, updateCustomer, deleteCustomer, getPendingCustomers, markCustomerSynced, getProducts, createProduct } = require('./database');

// ✅ Windows compatible isDev check
const isDev = process.env.NODE_ENV === 'development' || 
              !app.isPackaged ||
              process.argv.includes('--dev');

console.log('🚀 Running in:', isDev ? 'Development' : 'Production');

let mainWindow;
let backendProcess;

// ============ CREATE WINDOW ============
function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 720,
        minWidth: 1024,
        minHeight: 600,
        icon: path.join(__dirname, '../public/logo192.png'),
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        },
        frame: true,
        titleBarStyle: 'default',
        backgroundColor: '#1a1a2e',
        show: false
    });

    // Load the app
    const startURL = isDev 
        ? 'http://localhost:3000' 
        : `file://${path.join(__dirname, '../build/index.html')}`;

    mainWindow.loadURL(startURL);

    // Show window when ready
    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

    // Open DevTools in development
    if (isDev) {
        mainWindow.webContents.openDevTools();
    }

    // Handle window closed
    mainWindow.on('closed', () => {
        mainWindow = null;
    });

    createMenu();
}

// ============ CREATE MENU ============
function createMenu() {
    const template = [
        {
            label: 'File',
            submenu: [
                {
                    label: 'Dashboard',
                    click: () => {
                        mainWindow.loadURL(
                            isDev ? 'http://localhost:3000' : `file://${path.join(__dirname, '../build/index.html')}`
                        );
                    }
                },
                { type: 'separator' },
                {
                    label: 'Exit',
                    click: () => {
                        app.quit();
                    }
                }
            ]
        },
        {
            label: 'View',
            submenu: [
                { role: 'reload' },
                { role: 'forceReload' },
                { role: 'toggleDevTools' },
                { type: 'separator' },
                { role: 'resetZoom' },
                { role: 'zoomIn' },
                { role: 'zoomOut' },
                { type: 'separator' },
                { role: 'togglefullscreen' }
            ]
        },
        {
            label: 'Window',
            submenu: [
                { role: 'minimize' },
                { role: 'close' }
            ]
        },
        {
            label: 'Help',
            submenu: [
                {
                    label: 'About',
                    click: () => {
                        mainWindow.loadURL(
                            isDev ? 'http://localhost:3000/about' : `file://${path.join(__dirname, '../build/index.html')}`
                        );
                    }
                }
            ]
        }
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
}

// ============ START BACKEND ============
function startBackend() {
    if (isDev) {
        console.log('🚀 Starting backend server...');
        
        // Check if backend folder exists
        const backendPath = path.join(__dirname, '../../backend');
        if (!fs.existsSync(backendPath)) {
            console.error('❌ Backend folder not found:', backendPath);
            return;
        }

        backendProcess = spawn('go', ['run', 'cmd/main.go'], {
            cwd: backendPath,
            shell: true,
            stdio: 'pipe',
            env: { ...process.env }
        });

        backendProcess.stdout.on('data', (data) => {
            console.log(`[Backend]: ${data}`);
        });

        backendProcess.stderr.on('data', (data) => {
            console.error(`[Backend Error]: ${data}`);
        });

        backendProcess.on('error', (err) => {
            console.error('Failed to start backend:', err);
        });

        backendProcess.on('close', (code) => {
            console.log(`Backend process exited with code ${code}`);
        });
    }
}

// ============ STOP BACKEND ============
function stopBackend() {
    if (backendProcess) {
        console.log('🛑 Stopping backend server...');
        if (process.platform === 'win32') {
            spawn('taskkill', ['/pid', backendProcess.pid, '/f', '/t']);
        } else {
            backendProcess.kill();
        }
        backendProcess = null;
    }
}

// ============ APP EVENTS ============
app.whenReady().then(() => {
    // startBackend();
    createWindow();
});

app.on('window-all-closed', () => {
    stopBackend();
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    if (mainWindow === null) {
        createWindow();
    }
});

app.on('before-quit', () => {
    stopBackend();
});

// ============ IPC HANDLERS ============
ipcMain.handle('get-version', () => {
    return app.getVersion();
});

ipcMain.handle('get-platform', () => {
    return process.platform;
});

console.log('✅ Electron main process started');