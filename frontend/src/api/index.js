/**
 * API Layer - Dual Mode
 *
 * 🖥️ ELECTRON mode  (window.electronAPI exists):
 *    - Login  → GET data from PostgreSQL → Save to SQLite
 *    - Read   → Read from SQLite (always works offline)
 *    - Write  → Save to SQLite → Add to sync_queue
 *    - Sync   → sync_queue → RabbitMQ → PostgreSQL  (when online)
 *
 * 🌐 WEB mode  (normal browser, localhost:3000):
 *    - All operations → directly to backend → PostgreSQL
 *    - No SQLite, no RabbitMQ
 */

import axios from 'axios';

const API_BASE_URL = 'http://localhost:8080/api';

// ── Detect which mode we are in ──────────────────────────────────────────────
export const isElectron = () => {
    return typeof window !== 'undefined' && !!window.electronAPI;
};

// ── Axios instance (used in WEB mode and for Electron online operations) ──────
const api = axios.create({
    baseURL: API_BASE_URL,
    headers: { 'Content-Type': 'application/json' },
    timeout: 5000,
});

api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) config.headers.Authorization = `Bearer ${token}`;
        return config;
    },
    (error) => Promise.reject(error)
);

// ── Check if backend is reachable ─────────────────────────────────────────────
export const isOnline = async () => {
    if (isElectron()) {
        // Use Electron IPC to check (avoids CORS issues)
        try {
            return await window.electronAPI.checkConnection();
        } catch {
            return false;
        }
    }
    // Web mode: hit /health endpoint
    try {
        await api.get('/health', { timeout: 2000 });
        return true;
    } catch {
        return false;
    }
};

// ============================================================================
// AUTH
// ============================================================================

export const login = async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    const { token } = response.data;

    if (token) {
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify({
            email: credentials.email,
            username: credentials.email.split('@')[0],
        }));

        // 🖥️ ELECTRON: Pull all data from PostgreSQL → SQLite after login
        if (isElectron()) {
            console.log('🔄 Electron: pulling data from PostgreSQL → SQLite...');
            await window.electronAPI.triggerSync(); // first push any pending
            await window.electronAPI.checkConnection().then(async (online) => {
                if (online) {
                    await _pullDataFromBackend(token);
                }
            });
        }
    }

    return response;
};

// Pull data from backend API and store in SQLite (Electron only)
const _pullDataFromBackend = async (token) => {
    try {
        const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

        const [custRes, prodRes, txRes] = await Promise.all([
            fetch(`${API_BASE_URL}/customers`, { headers }),
            fetch(`${API_BASE_URL}/products`, { headers }),
            fetch(`${API_BASE_URL}/stocks/history`, { headers }),
        ]);

        const customers = (await custRes.json())?.data || [];
        const products = (await prodRes.json())?.data || [];
        const transactions = (await txRes.json())?.data || [];

        await window.electronAPI.bulkInsertCustomers(customers);
        await window.electronAPI.bulkInsertProducts(products);
        await window.electronAPI.bulkInsertTransactions(transactions);

        console.log(`✅ Pulled from PostgreSQL → SQLite: ${customers.length} customers, ${products.length} products, ${transactions.length} tx`);
    } catch (err) {
        console.error('❌ Error pulling from backend:', err);
    }
};

export const register = (userData) => api.post('/auth/register', userData);

export const logout = async () => {
    // Sync before logout (Electron)
    if (isElectron()) {
        await window.electronAPI.triggerSync().catch(() => {});
    }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
};

export const getCurrentUser = () => {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
};

export const isAuthenticated = () => !!localStorage.getItem('token');

// ============================================================================
// CUSTOMERS
// ============================================================================

export const getCustomers = async (search = '') => {
    // 🖥️ ELECTRON: Read from SQLite
    if (isElectron()) {
        const customers = await window.electronAPI.getCustomers();
        const filtered = search
            ? customers.filter(c =>
                c.full_name?.toLowerCase().includes(search.toLowerCase()) ||
                c.email?.toLowerCase().includes(search.toLowerCase()) ||
                c.phone_number?.includes(search))
            : customers;

        return {
            data: {
                data: filtered,
                pagination: { page: 1, limit: filtered.length, total: filtered.length, total_pages: 1 },
            },
        };
    }

    // 🌐 WEB: Direct to PostgreSQL
    return api.get(`/customers${search ? `?search=${search}` : ''}`);
};

export const createCustomer = async (data) => {
    // 🖥️ ELECTRON: Save to SQLite (sync queue handles PostgreSQL later)
    if (isElectron()) {
        const newCustomer = await window.electronAPI.createCustomer(data);
        return { data: { data: newCustomer } };
    }

    // 🌐 WEB: Direct to PostgreSQL
    return api.post('/customers', data);
};

export const updateCustomer = async (id, data) => {
    if (isElectron()) {
        const updated = await window.electronAPI.updateCustomer(id, data);
        return { data: { data: updated } };
    }
    return api.put(`/customers/${id}`, data);
};

export const deleteCustomer = async (id) => {
    if (isElectron()) {
        const result = await window.electronAPI.deleteCustomer(id);
        return { data: { success: result.deleted } };
    }
    return api.delete(`/customers/${id}`);
};

// ============================================================================
// PRODUCTS
// ============================================================================

export const getProducts = async (search = '') => {
    if (isElectron()) {
        const products = await window.electronAPI.getProducts();
        const filtered = search
            ? products.filter(p =>
                p.product_name?.toLowerCase().includes(search.toLowerCase()) ||
                p.category?.toLowerCase().includes(search.toLowerCase()))
            : products;

        return {
            data: {
                data: filtered,
                pagination: { page: 1, limit: filtered.length, total: filtered.length, total_pages: 1 },
            },
        };
    }

    return api.get(`/products${search ? `?search=${search}` : ''}`);
};

export const createProduct = async (data) => {
    if (isElectron()) {
        const newProduct = await window.electronAPI.createProduct(data);
        return { data: { data: newProduct } };
    }
    return api.post('/products', data);
};

export const updateProduct = async (id, data) => {
    if (isElectron()) {
        const updated = await window.electronAPI.updateProduct(id, data);
        return { data: { data: updated } };
    }
    return api.put(`/products/${id}`, data);
};

export const deleteProduct = async (id) => {
    if (isElectron()) {
        const result = await window.electronAPI.deleteProduct(id);
        return { data: { success: result.deleted } };
    }
    return api.delete(`/products/${id}`);
};

// ============================================================================
// STOCK / TRANSACTIONS
// ============================================================================

export const stockIn = async (data) => {
    if (isElectron()) {
        const txData = { ...data, transaction_type: 'IN' };
        const result = await window.electronAPI.createTransaction(txData);
        return { data: { data: result } };
    }
    return api.post('/stocks/in', data);
};

export const stockOut = async (data) => {
    if (isElectron()) {
        const txData = { ...data, transaction_type: 'OUT' };
        const result = await window.electronAPI.createTransaction(txData);
        return { data: { data: result } };
    }
    return api.post('/stocks/out', data);
};

export const getTransactionHistory = async () => {
    if (isElectron()) {
        const transactions = await window.electronAPI.getTransactions();
        return { data: { data: transactions } };
    }
    return api.get('/stocks/history');
};

// ============================================================================
// DASHBOARD
// ============================================================================

export const getDashboardStats = async () => {
    try {
        if (isElectron()) {
            const [customers, products, transactions] = await Promise.all([
                window.electronAPI.getCustomers(),
                window.electronAPI.getProducts(),
                window.electronAPI.getTransactions(),
            ]);
            const totalStock = products.reduce((sum, p) => sum + (p.available_quantity || 0), 0);
            return {
                totalCustomers: customers.length,
                totalProducts: products.length,
                totalStock,
                totalTransactions: transactions.length,
            };
        }

        const [custRes, prodRes, txRes] = await Promise.all([
            api.get('/customers'),
            api.get('/products'),
            api.get('/stocks/history'),
        ]);

        const customers = custRes.data.data || [];
        const products = prodRes.data.data || [];
        const transactions = txRes.data.data || [];
        const totalStock = products.reduce((sum, p) => sum + (p.available_quantity || 0), 0);

        return {
            totalCustomers: customers.length,
            totalProducts: products.length,
            totalStock,
            totalTransactions: transactions.length,
        };
    } catch (error) {
        console.error('Error fetching dashboard stats:', error);
        return { totalCustomers: 0, totalProducts: 0, totalStock: 0, totalTransactions: 0 };
    }
};

// ============================================================================
// SYNC (Electron only)
// ============================================================================

export const syncData = async () => {
    if (!isElectron()) return { synced: 0, message: 'Web mode - no sync needed' };

    const online = await isOnline();
    if (!online) return { synced: 0, message: 'Offline - sync skipped' };

    try {
        const result = await window.electronAPI.triggerSync();
        return {
            synced: result.synced || 0,
            message: `Synced ${result.synced || 0} items to backend`,
        };
    } catch (err) {
        return { synced: 0, message: 'Sync failed: ' + err.message };
    }
};

export const getOfflineQueueStatus = async () => {
    if (!isElectron()) return { queueLength: 0 };
    try {
        const count = await window.electronAPI.getSyncQueueCount();
        return { queueLength: count };
    } catch {
        return { queueLength: 0 };
    }
};

export default api;