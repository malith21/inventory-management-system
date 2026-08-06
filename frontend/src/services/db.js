// IndexedDB Service - Offline Storage
let db = null;
const DB_NAME = 'InventoryDB';
const DB_VERSION = 1;

// Initialize IndexedDB
export const initDB = () => {
    return new Promise((resolve, reject) => {
        if (db) {
            resolve(db);
            return;
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            const database = event.target.result;
            
            // Customers Store
            if (!database.objectStoreNames.contains('customers')) {
                const store = database.createObjectStore('customers', { 
                    keyPath: 'id', 
                    autoIncrement: true 
                });
                store.createIndex('email', 'email', { unique: false });
                store.createIndex('synced', 'synced');
                store.createIndex('created_at', 'created_at');
            }
            
            // Products Store
            if (!database.objectStoreNames.contains('products')) {
                const store = database.createObjectStore('products', { 
                    keyPath: 'id', 
                    autoIncrement: true 
                });
                store.createIndex('synced', 'synced');
                store.createIndex('category', 'category');
            }
            
            // Transactions Store
            if (!database.objectStoreNames.contains('transactions')) {
                const store = database.createObjectStore('transactions', { 
                    keyPath: 'id', 
                    autoIncrement: true 
                });
                store.createIndex('synced', 'synced');
                store.createIndex('product_id', 'product_id');
            }
            
            // Offline Queue
            if (!database.objectStoreNames.contains('offlineQueue')) {
                database.createObjectStore('offlineQueue', { 
                    keyPath: 'id', 
                    autoIncrement: true 
                });
            }
        };

        request.onsuccess = (event) => {
            db = event.target.result;
            console.log('✅ IndexedDB initialized successfully');
            resolve(db);
        };

        request.onerror = (event) => {
            console.error('❌ IndexedDB error:', event.target.error);
            reject(event.target.error);
        };
    });
};

// ==================== CUSTOMERS ====================

export const getOfflineCustomers = async () => {
    const database = await initDB();
    
    return new Promise((resolve, reject) => {
        const transaction = database.transaction(['customers'], 'readonly');
        const store = transaction.objectStore('customers');
        const request = store.getAll();
        
        request.onsuccess = () => {
            const customers = request.result || [];
            customers.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            resolve(customers);
        };
        request.onerror = () => reject(request.error);
    });
};

export const saveCustomerOffline = async (customer) => {
    const database = await initDB();
    
    return new Promise((resolve, reject) => {
        const transaction = database.transaction(['customers'], 'readwrite');
        const store = transaction.objectStore('customers');
        
        const data = {
            ...customer,
            synced: 0,
            created_at: new Date().toISOString()
        };
        
        const request = store.add(data);
        
        request.onsuccess = () => {
            const id = request.result;
            addToOfflineQueue({
                type: 'customer',
                action: 'create',
                data: { ...data, id: id }
            });
            resolve(id);
        };
        request.onerror = () => reject(request.error);
    });
};

export const updateCustomerOffline = async (id, customerData) => {
    const database = await initDB();
    
    return new Promise((resolve, reject) => {
        const transaction = database.transaction(['customers'], 'readwrite');
        const store = transaction.objectStore('customers');
        
        const request = store.get(id);
        
        request.onsuccess = () => {
            const customer = request.result;
            if (!customer) {
                reject(new Error('Customer not found'));
                return;
            }
            
            const updated = {
                ...customer,
                ...customerData,
                synced: 0
            };
            
            const updateRequest = store.put(updated);
            updateRequest.onsuccess = () => {
                addToOfflineQueue({
                    type: 'customer',
                    action: 'update',
                    data: updated
                });
                resolve(updated);
            };
            updateRequest.onerror = () => reject(updateRequest.error);
        };
        request.onerror = () => reject(request.error);
    });
};

export const deleteCustomerOffline = async (id) => {
    const database = await initDB();
    
    return new Promise((resolve, reject) => {
        const transaction = database.transaction(['customers'], 'readwrite');
        const store = transaction.objectStore('customers');
        
        const request = store.delete(id);
        request.onsuccess = () => {
            addToOfflineQueue({
                type: 'customer',
                action: 'delete',
                data: { id: id }
            });
            resolve({ success: true, id: id });
        };
        request.onerror = () => reject(request.error);
    });
};

export const markCustomerSynced = async (id) => {
    const database = await initDB();
    
    return new Promise((resolve, reject) => {
        const transaction = database.transaction(['customers'], 'readwrite');
        const store = transaction.objectStore('customers');
        
        const request = store.get(id);
        request.onsuccess = () => {
            const customer = request.result;
            if (customer) {
                customer.synced = 1;
                store.put(customer);
            }
            resolve();
        };
        request.onerror = () => reject(request.error);
    });
};

// ==================== PRODUCTS ====================

export const getOfflineProducts = async () => {
    const database = await initDB();
    
    return new Promise((resolve, reject) => {
        const transaction = database.transaction(['products'], 'readonly');
        const store = transaction.objectStore('products');
        const request = store.getAll();
        
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error);
    });
};

export const saveProductOffline = async (product) => {
    const database = await initDB();
    
    return new Promise((resolve, reject) => {
        const transaction = database.transaction(['products'], 'readwrite');
        const store = transaction.objectStore('products');
        
        const data = {
            ...product,
            synced: 0,
            created_at: new Date().toISOString()
        };
        
        const request = store.add(data);
        request.onsuccess = () => {
            const id = request.result;
            addToOfflineQueue({
                type: 'product',
                action: 'create',
                data: { ...data, id: id }
            });
            resolve(id);
        };
        request.onerror = () => reject(request.error);
    });
};

// ==================== OFFLINE QUEUE ====================

export const addToOfflineQueue = async (item) => {
    const database = await initDB();
    
    return new Promise((resolve, reject) => {
        const transaction = database.transaction(['offlineQueue'], 'readwrite');
        const store = transaction.objectStore('offlineQueue');
        
        const data = {
            ...item,
            data: JSON.stringify(item.data),
            created_at: new Date().toISOString()
        };
        
        const request = store.add(data);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
};

export const getOfflineQueue = async () => {
    const database = await initDB();
    
    return new Promise((resolve, reject) => {
        const transaction = database.transaction(['offlineQueue'], 'readonly');
        const store = transaction.objectStore('offlineQueue');
        const request = store.getAll();
        
        request.onsuccess = () => {
            const items = (request.result || []).map(item => ({
                ...item,
                data: JSON.parse(item.data)
            }));
            resolve(items);
        };
        request.onerror = () => reject(request.error);
    });
};

export const removeFromOfflineQueue = async (id) => {
    const database = await initDB();
    
    return new Promise((resolve, reject) => {
        const transaction = database.transaction(['offlineQueue'], 'readwrite');
        const store = transaction.objectStore('offlineQueue');
        const request = store.delete(id);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
};

// ==================== SYNC ====================

export const syncOfflineData = async () => {
    const offlineQueue = await getOfflineQueue();
    
    if (offlineQueue.length === 0) {
        return { synced: 0, message: 'No pending data to sync' };
    }
    
    let syncedCount = 0;
    const token = localStorage.getItem('token');
    
    if (!token) {
        return { synced: 0, message: 'Please login first' };
    }
    
    for (const item of offlineQueue) {
        try {
            let url = `http://localhost:8080/api/${item.type}s`;
            let method = 'POST';
            let body = item.data;

            if (item.action === 'create') {
                const { id, ...cleanData } = item.data;
                body = cleanData;
            }

            if (item.action === 'update') {
                method = 'PUT';
                url = `http://localhost:8080/api/${item.type}s/${item.data.id}`;
            } else if (item.action === 'delete') {
                method = 'DELETE';
                url = `http://localhost:8080/api/${item.type}s/${item.data.id}`;
                body = null;
            }
            
            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: body ? JSON.stringify(body) : undefined
            });
            
            if (response.ok) {
                await removeFromOfflineQueue(item.id);
                syncedCount++;
                console.log(`✅ Synced: ${item.type} ${item.action}`);
            }
        } catch (error) {
            console.error('Failed to sync:', error);
        }
    }
    
    return { synced: syncedCount, message: `Synced ${syncedCount} items` };
};