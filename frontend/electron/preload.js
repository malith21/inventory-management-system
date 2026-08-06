const { contextBridge, ipcRenderer } = require('electron');

console.log('🔌 Preload script loading...');

// Expose protected methods to renderer process
contextBridge.exposeInMainWorld('electronAPI', {
    // Version & Platform
    getVersion: () => ipcRenderer.invoke('get-version'),
    getPlatform: () => ipcRenderer.invoke('get-platform'),
    openExternal: (url) => {
        const { shell } = require('electron');
        shell.openExternal(url);
    },
    
    // ============ SQLite DATABASE OPERATIONS ============
    // Customers - ✅ Add these!
    getCustomers: () => ipcRenderer.invoke('db:getCustomers'),
    createCustomer: (customer) => ipcRenderer.invoke('db:createCustomer', customer),
    updateCustomer: (id, customer) => ipcRenderer.invoke('db:updateCustomer', id, customer),
    deleteCustomer: (id) => ipcRenderer.invoke('db:deleteCustomer', id),
    getPendingCustomers: () => ipcRenderer.invoke('db:getPendingCustomers'),
    markCustomerSynced: (id) => ipcRenderer.invoke('db:markCustomerSynced', id),
    
    // Products
    getProducts: () => ipcRenderer.invoke('db:getProducts'),
    createProduct: (product) => ipcRenderer.invoke('db:createProduct', product),
});

console.log('✅ Electron preload script loaded successfully');