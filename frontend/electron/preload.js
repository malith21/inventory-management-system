const { contextBridge, ipcRenderer } = require('electron');

console.log('🔌 Preload script loading...');

// Expose protected methods to renderer process
contextBridge.exposeInMainWorld('electronAPI', {
    getVersion: () => ipcRenderer.invoke('get-version'),
    getPlatform: () => ipcRenderer.invoke('get-platform'),
    openExternal: (url) => {
        const { shell } = require('electron');
        shell.openExternal(url);
    }
});

console.log('✅ Electron preload script loaded successfully');