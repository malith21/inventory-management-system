import axios from 'axios';

const API_BASE_URL = 'http://localhost:8080/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ============ INTERCEPTORS ============
// Request interceptor - Add token to all requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - Handle token expiration
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Redirect to login page
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ============ AUTH ============
export const register = (data) => api.post('/auth/register', data);

export const login = (data) => api.post('/auth/login', data);

export const logout = () => {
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
export const getCustomers = (search = '', page = 1, limit = 10) => 
  api.get(`/customers?search=${search}&page=${page}&limit=${limit}`);

export const getCustomerById = (id) => 
  api.get(`/customers/${id}`);

export const createCustomer = (data) => 
  api.post('/customers', data);

export const updateCustomer = (id, data) => 
  api.put(`/customers/${id}`, data);

export const deleteCustomer = (id) => 
  api.delete(`/customers/${id}`);

// ============ PRODUCTS ============
export const getProducts = (search = '', page = 1, limit = 10) => 
  api.get(`/products?search=${search}&page=${page}&limit=${limit}`);

export const getProductById = (id) => 
  api.get(`/products/${id}`);

export const createProduct = (data) => 
  api.post('/products', data);

export const updateProduct = (id, data) => 
  api.put(`/products/${id}`, data);

export const deleteProduct = (id) => 
  api.delete(`/products/${id}`);

// ============ STOCK ============
export const stockIn = (data) => 
  api.post('/stocks/in', data);

export const stockOut = (data) => 
  api.post('/stocks/out', data);

export const getTransactionHistory = () => 
  api.get('/stocks/history');

// ============ DASHBOARD STATS ============
// ============ DASHBOARD STATS ============
export const getDashboardStats = async () => {
  try {
    const [customersRes, productsRes, transactionsRes] = await Promise.all([
      getCustomers(),
      getProducts(),
      getTransactionHistory()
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
};;

export default api;