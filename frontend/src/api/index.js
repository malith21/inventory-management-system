import axios from 'axios';
import { 
    saveCustomerOffline,
    updateCustomerOffline,
    deleteCustomerOffline,
    syncOfflineData,
    getOfflineQueue,
    addToOfflineQueue,
    initDB,
    getOfflineCustomers,
    markCustomerSynced
} from '../services/db';

const API_BASE_URL = 'http://localhost:8080/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 5000,
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ============ ONLINE STATUS ============
export const isOnline = async () => {
    try {
        await api.get('/health', { timeout: 2000 });
        return true;
    } catch {
        return false;
    }
};

// ============ AUTH ============
export const login = async (credentials) => {
  const response = await api.post('/auth/login', credentials);
  if (response.data.token) {
    localStorage.setItem('token', response.data.token);
    localStorage.setItem('user', JSON.stringify({
      email: credentials.email,
      username: credentials.email.split('@')[0]
    }));
    
    // ✅ Load all data from PostgreSQL
    await loadAllDataFromPostgreSQL();
    
    // ✅ Sync pending data
    setTimeout(async () => {
        const result = await syncOfflineData();
        console.log('📦 Sync after login:', result);
    }, 2000);
  }
  return response;
};

// ✅ Load all data from PostgreSQL to SQLite
const loadAllDataFromPostgreSQL = async () => {
    try {
        const token = localStorage.getItem('token');
        if (!token) return;

        // Load Customers
        const customersRes = await api.get('/customers');
        const customers = customersRes.data.data || [];
        
        // Load Products
        const productsRes = await api.get('/products');
        const products = productsRes.data.data || [];
        
        // Load Transactions
        const transactionsRes = await api.get('/stocks/history');
        const transactions = transactionsRes.data.data || [];

        // Save to SQLite
        const db = await initDB();
        
        // Save Customers
        let tx = db.transaction(['customers'], 'readwrite');
        let store = tx.objectStore('customers');
        store.clear();
        for (const customer of customers) {
            store.add({
                ...customer,
                synced: 1
            });
        }
        await tx.done;

        // Save Products
        tx = db.transaction(['products'], 'readwrite');
        store = tx.objectStore('products');
        store.clear();
        for (const product of products) {
            store.add({
                ...product,
                synced: 1
            });
        }
        await tx.done;

        // Save Transactions
        tx = db.transaction(['transactions'], 'readwrite');
        store = tx.objectStore('transactions');
        store.clear();
        for (const transaction of transactions) {
            store.add({
                ...transaction,
                synced: 1
            });
        }
        await tx.done;

        console.log('✅ All data loaded from PostgreSQL to SQLite');
    } catch (error) {
        console.error('❌ Error loading data from PostgreSQL:', error);
    }
};

export const register = async (userData) => {
  return api.post('/auth/register', userData);
};

export const logout = async () => {
    // ✅ Sync all pending data before logout
    const online = await isOnline();
    if (online) {
        const result = await syncOfflineData();
        console.log('📦 Sync before logout:', result);
    }
    
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
};

export const getCurrentUser = () => {
  const user = localStorage.getItem('user');
  return user ? JSON.parse(user) : null;
};

export const isAuthenticated = () => {
  return !!localStorage.getItem('token');
};

// ============ CUSTOMERS ============
export const getCustomers = async (search = '') => {
    const online = await isOnline();
    
    if (online) {
        try {
            const response = await api.get(`/customers?search=${search}`);
            const customers = response.data.data || [];
            
            // ✅ Save to SQLite for offline use
            const db = await initDB();
            const tx = db.transaction(['customers'], 'readwrite');
            const store = tx.objectStore('customers');
            store.clear();
            for (const customer of customers) {
                store.add({
                    ...customer,
                    synced: 1
                });
            }
            await tx.done;
            
            return response;
        } catch (error) {
            console.error('Error fetching from PostgreSQL:', error);
            const customers = await getOfflineCustomers();
            return {
                data: {
                    data: customers,
                    pagination: {
                        page: 1,
                        limit: customers.length,
                        total: customers.length,
                        total_pages: 1
                    }
                }
            };
        }
    } else {
        const customers = await getOfflineCustomers();
        return {
            data: {
                data: customers,
                pagination: {
                    page: 1,
                    limit: customers.length,
                    total: customers.length,
                    total_pages: 1
                }
            }
        };
    }
};

export const createCustomer = async (data) => {
    const online = await isOnline();
    
    // ✅ ALWAYS save to SQLite first
    const id = await saveCustomerOffline(data);
    const newCustomer = { ...data, id: id, synced: 0 };
    
    // ✅ ALWAYS add to queue
    await addToOfflineQueue({
        type: 'customer',
        action: 'create',
        data: newCustomer
    });
    
    // ✅ If online, also save to PostgreSQL
    if (online) {
        try {
            const response = await api.post('/customers', data);
            await markCustomerSynced(id);
            return response;
        } catch (error) {
            console.error('Error saving to PostgreSQL:', error);
            return {
                data: {
                    data: newCustomer
                }
            };
        }
    }
    
    return {
        data: {
            data: newCustomer
        }
    };
};

export const updateCustomer = async (id, data) => {
    const online = await isOnline();
    
    const updated = await updateCustomerOffline(id, data);
    
    await addToOfflineQueue({
        type: 'customer',
        action: 'update',
        data: updated
    });
    
    if (online) {
        try {
            const response = await api.put(`/customers/${id}`, data);
            await markCustomerSynced(id);
            return response;
        } catch (error) {
            console.error('Error updating PostgreSQL:', error);
            return {
                data: {
                    data: updated
                }
            };
        }
    }
    
    return {
        data: {
            data: updated
        }
    };
};

export const deleteCustomer = async (id) => {
    const online = await isOnline();
    
    await deleteCustomerOffline(id);
    
    await addToOfflineQueue({
        type: 'customer',
        action: 'delete',
        data: { id: id }
    });
    
    if (online) {
        try {
            const response = await api.delete(`/customers/${id}`);
            return response;
        } catch (error) {
            console.error('Error deleting from PostgreSQL:', error);
            return { data: { success: true } };
        }
    }
    
    return { data: { success: true } };
};

// ============ PRODUCTS ============
export const getProducts = async (search = '') => {
    const online = await isOnline();
    
    if (online) {
        try {
            const response = await api.get(`/products?search=${search}`);
            const products = response.data.data || [];
            
            const db = await initDB();
            const tx = db.transaction(['products'], 'readwrite');
            const store = tx.objectStore('products');
            store.clear();
            for (const product of products) {
                store.add({
                    ...product,
                    synced: 1
                });
            }
            await tx.done;
            return response;
        } catch (error) {
            console.error('Error fetching products:', error);
            return {
                data: {
                    data: [],
                    pagination: {
                        page: 1,
                        limit: 0,
                        total: 0,
                        total_pages: 1
                    }
                }
            };
        }
    }
    
    return {
        data: {
            data: [],
            pagination: {
                page: 1,
                limit: 0,
                total: 0,
                total_pages: 1
            }
        }
    };
};

export const createProduct = async (data) => {
    const online = await isOnline();
    
    if (online) {
        const response = await api.post('/products', data);
        return response;
    }
    
    return {
        data: {
            data: { ...data, id: Date.now(), created_at: new Date().toISOString() }
        }
    };
};

export const updateProduct = (id, data) => {
  return api.put(`/products/${id}`, data);
};

export const deleteProduct = (id) => {
  return api.delete(`/products/${id}`);
};

// ============ STOCK ============
export const stockIn = (data) => {
  return api.post('/stocks/in', data);
};

export const stockOut = (data) => {
  return api.post('/stocks/out', data);
};

export const getTransactionHistory = () => {
  return api.get('/stocks/history');
};

// ============ DASHBOARD ============
export const getDashboardStats = async () => {
  try {
    const online = await isOnline();
    
    if (!online) {
        const customers = await getOfflineCustomers();
        return {
            totalCustomers: customers.length,
            totalProducts: 0,
            totalStock: 0,
            totalTransactions: 0
        };
    }
    
    const [customersRes, productsRes, transactionsRes] = await Promise.all([
      api.get('/customers'),
      api.get('/products'),
      api.get('/stocks/history')
    ]);

    const customers = customersRes.data.data || [];
    const products = productsRes.data.data || [];
    const transactions = transactionsRes.data.data || [];

    const totalStock = products.reduce((sum, p) => sum + (p.available_quantity || 0), 0);

    return {
      totalCustomers: customers.length,
      totalProducts: products.length,
      totalStock: totalStock,
      totalTransactions: transactions.length
    };
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return {
      totalCustomers: 0,
      totalProducts: 0,
      totalStock: 0,
      totalTransactions: 0
    };
  }
};

// ============ SYNC ============
export const syncData = async () => {
    const online = await isOnline();
    if (online) {
        const result = await syncOfflineData();
        return result;
    }
    return { synced: 0, message: 'Offline - Cannot sync' };
};

export const getOfflineQueueStatus = async () => {
    const queue = await getOfflineQueue();
    return {
        queueLength: queue.length
    };
};

export default api;