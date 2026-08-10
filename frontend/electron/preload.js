const { contextBridge, ipcRenderer } = require('electron');

console.log('🔌 Preload script loading...');

contextBridge.exposeInMainWorld('electronAPI', {
    // ── System ──────────────────────────────────────────────
    getVersion: () => ipcRenderer.invoke('get-version'),
    getPlatform: () => ipcRenderer.invoke('get-platform'),
    isElectron: true,

    // ── Customers ────────────────────────────────────────────
    getCustomers: () => ipcRenderer.invoke('db:getCustomers'),
    getCustomerById: (id) => ipcRenderer.invoke('db:getCustomerById', id),
    createCustomer: (data) => ipcRenderer.invoke('db:createCustomer', data),
    updateCustomer: (id, data) => ipcRenderer.invoke('db:updateCustomer', id, data),
    deleteCustomer: (id) => ipcRenderer.invoke('db:deleteCustomer', id),
    bulkInsertCustomers: (data) => ipcRenderer.invoke('db:bulkInsertCustomers', data),
    getPendingCustomers: () => ipcRenderer.invoke('db:getPendingCustomers'),
    markCustomerSynced: (id) => ipcRenderer.invoke('db:markCustomerSynced', id),

    // ── Products ─────────────────────────────────────────────
    getProducts: () => ipcRenderer.invoke('db:getProducts'),
    getProductById: (id) => ipcRenderer.invoke('db:getProductById', id),
    createProduct: (data) => ipcRenderer.invoke('db:createProduct', data),
    updateProduct: (id, data) => ipcRenderer.invoke('db:updateProduct', id, data),
    deleteProduct: (id) => ipcRenderer.invoke('db:deleteProduct', id),
    bulkInsertProducts: (data) => ipcRenderer.invoke('db:bulkInsertProducts', data),
    getPendingProducts: () => ipcRenderer.invoke('db:getPendingProducts'),
    markProductSynced: (id) => ipcRenderer.invoke('db:markProductSynced', id),

    // ── Transactions ──────────────────────────────────────────
    getTransactions: () => ipcRenderer.invoke('db:getTransactions'),
    createTransaction: (data) => ipcRenderer.invoke('db:createTransaction', data),
    bulkInsertTransactions: (data) => ipcRenderer.invoke('db:bulkInsertTransactions', data),
    getPendingTransactions: () => ipcRenderer.invoke('db:getPendingTransactions'),

    // ── Sync Queue ────────────────────────────────────────────
    getSyncQueue: () => ipcRenderer.invoke('db:getSyncQueue'),
    getSyncQueueCount: () => ipcRenderer.invoke('db:getSyncQueueCount'),
    removeFromSyncQueue: (id) => ipcRenderer.invoke('db:removeFromSyncQueue', id),
    clearSyncQueue: () => ipcRenderer.invoke('db:clearSyncQueue'),

    // ── Sync Trigger ──────────────────────────────────────────
    // Tells main process to push sync queue → RabbitMQ → PostgreSQL
    triggerSync: () => ipcRenderer.invoke('sync:trigger'),
    checkConnection: () => ipcRenderer.invoke('sync:checkConnection'),

    // ── Sync Complete Event ───────────────────────────────────
    // Called by main process after syncing SQLite → RabbitMQ → PostgreSQL
    // callback receives: { synced, total, syncedIds }
    onSyncComplete: (callback) => ipcRenderer.on('sync:complete', (_event, result) => callback(result)),
    removeSyncCompleteListener: () => ipcRenderer.removeAllListeners('sync:complete'),
});

console.log('✅ Electron preload script loaded successfully');