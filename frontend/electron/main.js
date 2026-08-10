const { app, BrowserWindow, ipcMain, Menu } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');

// ── RabbitMQ (amqplib) for Electron ────────────────────────────────────────
let amqpConnection = null;
let amqpChannel = null;

const RABBITMQ_URL = process.env.RABBITMQ_URL || 'amqp://guest:guest@localhost:5672';
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8080';
const CHECK_INTERVAL_MS = 30000; // 30s connection check

// ── SQLite DB module ────────────────────────────────────────────────────────
const {
    initDatabase,
    getCustomers, getCustomerById, createCustomer, updateCustomer, deleteCustomer,
    bulkInsertCustomers, getPendingCustomers, markCustomerSynced,
    getProducts, getProductById, createProduct, updateProduct, deleteProduct,
    bulkInsertProducts, getPendingProducts, markProductSynced,
    getTransactions, createTransaction, bulkInsertTransactions, getPendingTransactions,
    getSyncQueue, getSyncQueueCount, removeFromSyncQueue, clearSyncQueue,
} = require('./database');

// ── isDev check ──────────────────────────────────────────────────────────────
const isDev = process.env.NODE_ENV === 'development' ||
    !app.isPackaged ||
    process.argv.includes('--dev');

console.log('🚀 Running in:', isDev ? 'Development' : 'Production');

let mainWindow;
let syncInterval = null;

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
            preload: path.join(__dirname, 'preload.js'),
        },
        frame: true,
        titleBarStyle: 'default',
        backgroundColor: '#1a1a2e',
        show: false,
    });

    const startURL = isDev
        ? 'http://localhost:3000'
        : `file://${path.join(__dirname, '../build/index.html')}`;

    mainWindow.loadURL(startURL);

    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

    if (isDev) {
        mainWindow.webContents.openDevTools();
    }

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
                    click: () => mainWindow.loadURL(
                        isDev ? 'http://localhost:3000' : `file://${path.join(__dirname, '../build/index.html')}`
                    ),
                },
                { type: 'separator' },
                { label: 'Exit', click: () => app.quit() },
            ],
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
                { role: 'togglefullscreen' },
            ],
        },
        {
            label: 'Window',
            submenu: [{ role: 'minimize' }, { role: 'close' }],
        },
    ];
    Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// ============ RABBITMQ ============
async function connectRabbitMQ() {
    try {
        const amqp = require('amqplib');
        amqpConnection = await amqp.connect(RABBITMQ_URL);
        amqpChannel = await amqpConnection.createChannel();

        const queues = ['inventory.customers', 'inventory.products', 'inventory.transactions'];
        for (const q of queues) {
            await amqpChannel.assertQueue(q, { durable: true });
        }

        console.log('✅ RabbitMQ connected from Electron');
        return true;
    } catch (err) {
        console.warn('⚠️ RabbitMQ not available:', err.message);
        amqpChannel = null;
        amqpConnection = null;
        return false;
    }
}

async function publishToRabbitMQ(queueName, message) {
    if (!amqpChannel) {
        await connectRabbitMQ();
    }
    if (!amqpChannel) return false;

    try {
        amqpChannel.sendToQueue(
            queueName,
            Buffer.from(JSON.stringify(message)),
            { persistent: true }
        );
        return true;
    } catch (err) {
        console.error('❌ RabbitMQ publish error:', err.message);
        amqpChannel = null;
        return false;
    }
}

// ============ CONNECTION CHECK ============
function checkBackendConnection() {
    return new Promise((resolve) => {
        const url = new URL(BACKEND_URL + '/api/health');
        const req = http.get({ hostname: url.hostname, port: url.port || 8080, path: url.pathname, timeout: 3000 }, (res) => {
            resolve(res.statusCode === 200);
        });
        req.on('error', () => resolve(false));
        req.on('timeout', () => { req.destroy(); resolve(false); });
    });
}

// ============ SYNC: SQLite → RabbitMQ → PostgreSQL ============
async function syncToBackend() {
    const queue = await getSyncQueue();
    if (queue.length === 0) return { synced: 0 };

    const isOnline = await checkBackendConnection();
    if (!isOnline) {
        console.log('📴 Backend offline, sync skipped. Pending:', queue.length);
        return { synced: 0, pending: queue.length };
    }

    let synced = 0;
    const syncedIds = { customers: [], products: [], transactions: [] };

    for (const item of queue) {
        try {
            let queueName;
            if (item.entity_type === 'customer') queueName = 'inventory.customers';
            else if (item.entity_type === 'product') queueName = 'inventory.products';
            else if (item.entity_type === 'transaction') queueName = 'inventory.transactions';
            else continue;

            const message = {
                action: item.action,
                type: item.entity_type,
                data: item.data,
            };

            const ok = await publishToRabbitMQ(queueName, message);
            if (ok) {
                await removeFromSyncQueue(item.id);

                // ✅ Mark the record as synced in SQLite so UI shows "Synced"
                const recordId = item.data?.id;
                if (recordId) {
                    if (item.entity_type === 'customer' && item.action !== 'delete') {
                        await markCustomerSynced(recordId);
                        syncedIds.customers.push(recordId);
                        console.log(`✅ SQLite customer id=${recordId} marked as synced`);
                    } else if (item.entity_type === 'product' && item.action !== 'delete') {
                        await markProductSynced(recordId);
                        syncedIds.products.push(recordId);
                        console.log(`✅ SQLite product id=${recordId} marked as synced`);
                    } else if (item.entity_type === 'transaction' && item.action !== 'delete') {
                        syncedIds.transactions.push(recordId);
                    }
                }

                synced++;
                console.log(`✅ Synced [${item.entity_type}] ${item.action} → RabbitMQ`);
            }
        } catch (err) {
            console.error('❌ Sync error for item', item.id, err.message);
        }
    }

    console.log(`🔄 Sync complete: ${synced}/${queue.length} items pushed to RabbitMQ`);
    return { synced, total: queue.length, syncedIds };
}

// ============ LOGIN DATA PULL: PostgreSQL → SQLite ============
async function pullDataFromBackend(token) {
    const isOnline = await checkBackendConnection();
    if (!isOnline) {
        console.log('📴 Backend offline, skipping data pull');
        return false;
    }

    try {
        const https = require('http');

        const fetchFromBackend = (endpoint) => {
            return new Promise((resolve, reject) => {
                const url = new URL(BACKEND_URL + endpoint);
                const req = https.get(
                    {
                        hostname: url.hostname,
                        port: url.port || 8080,
                        path: url.pathname + url.search,
                        headers: { Authorization: `Bearer ${token}` },
                        timeout: 10000,
                    },
                    (res) => {
                        let data = '';
                        res.on('data', (chunk) => (data += chunk));
                        res.on('end', () => {
                            try { resolve(JSON.parse(data)); }
                            catch { resolve(null); }
                        });
                    }
                );
                req.on('error', reject);
                req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
            });
        };

        const [custRes, prodRes, txRes] = await Promise.all([
            fetchFromBackend('/api/customers'),
            fetchFromBackend('/api/products'),
            fetchFromBackend('/api/stocks/history'),
        ]);

        const customers = custRes?.data || [];
        const products = prodRes?.data || [];
        const transactions = txRes?.data || [];

        await bulkInsertCustomers(customers);
        await bulkInsertProducts(products);
        await bulkInsertTransactions(transactions);

        console.log(`✅ Pulled from PostgreSQL: ${customers.length} customers, ${products.length} products, ${transactions.length} transactions → SQLite`);
        return true;
    } catch (err) {
        console.error('❌ Error pulling data from backend:', err.message);
        return false;
    }
}

// ============ APP EVENTS ============
app.whenReady().then(async () => {
    await initDatabase();
    await connectRabbitMQ();
    createWindow();

    // Start periodic connection check & auto-sync
    syncInterval = setInterval(async () => {
        const result = await syncToBackend();
        if (result.synced > 0 && mainWindow) {
            mainWindow.webContents.send('sync:complete', result);
        }
    }, CHECK_INTERVAL_MS);
});

app.on('window-all-closed', () => {
    if (syncInterval) clearInterval(syncInterval);
    if (amqpChannel) amqpChannel.close().catch(() => {});
    if (amqpConnection) amqpConnection.close().catch(() => {});
    if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
    if (mainWindow === null) createWindow();
});

// ============ IPC HANDLERS ============

// System
ipcMain.handle('get-version', () => app.getVersion());
ipcMain.handle('get-platform', () => process.platform);

// Sync
ipcMain.handle('sync:trigger', async () => {
    const result = await syncToBackend();
    return result;
});

ipcMain.handle('sync:checkConnection', async () => {
    return await checkBackendConnection();
});

// Pull from backend (called at login)
ipcMain.handle('sync:pullFromBackend', async (event, token) => {
    return await pullDataFromBackend(token);
});

// ── Customer IPC ──────────────────────────────────────────────────────────
ipcMain.handle('db:getCustomers', () => getCustomers());
ipcMain.handle('db:getCustomerById', (e, id) => getCustomerById(id));
ipcMain.handle('db:createCustomer', (e, data) => createCustomer(data));
ipcMain.handle('db:updateCustomer', (e, id, data) => updateCustomer(id, data));
ipcMain.handle('db:deleteCustomer', (e, id) => deleteCustomer(id));
ipcMain.handle('db:bulkInsertCustomers', (e, data) => bulkInsertCustomers(data));
ipcMain.handle('db:getPendingCustomers', () => getPendingCustomers());
ipcMain.handle('db:markCustomerSynced', (e, id) => markCustomerSynced(id));

// ── Product IPC ───────────────────────────────────────────────────────────
ipcMain.handle('db:getProducts', () => getProducts());
ipcMain.handle('db:getProductById', (e, id) => getProductById(id));
ipcMain.handle('db:createProduct', (e, data) => createProduct(data));
ipcMain.handle('db:updateProduct', (e, id, data) => updateProduct(id, data));
ipcMain.handle('db:deleteProduct', (e, id) => deleteProduct(id));
ipcMain.handle('db:bulkInsertProducts', (e, data) => bulkInsertProducts(data));
ipcMain.handle('db:getPendingProducts', () => getPendingProducts());
ipcMain.handle('db:markProductSynced', (e, id) => markProductSynced(id));

// ── Transaction IPC ───────────────────────────────────────────────────────
ipcMain.handle('db:getTransactions', () => getTransactions());
ipcMain.handle('db:createTransaction', (e, data) => createTransaction(data));
ipcMain.handle('db:bulkInsertTransactions', (e, data) => bulkInsertTransactions(data));
ipcMain.handle('db:getPendingTransactions', () => getPendingTransactions());

// ── Sync Queue IPC ────────────────────────────────────────────────────────
ipcMain.handle('db:getSyncQueue', () => getSyncQueue());
ipcMain.handle('db:getSyncQueueCount', () => getSyncQueueCount());
ipcMain.handle('db:removeFromSyncQueue', (e, id) => removeFromSyncQueue(id));
ipcMain.handle('db:clearSyncQueue', () => clearSyncQueue());

console.log('✅ Electron main process started');