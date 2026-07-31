import axios from 'axios';

const API_BASE_URL = 'http://localhost:8080/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ============ CUSTOMERS ============
export const getCustomers = (search = '') => 
  api.get(`/customers?search=${search}`);

export const getCustomerById = (id) => 
  api.get(`/customers/${id}`);

export const createCustomer = (data) => 
  api.post('/customers', data);

export const updateCustomer = (id, data) => 
  api.put(`/customers/${id}`, data);

export const deleteCustomer = (id) => 
  api.delete(`/customers/${id}`);

// ============ PRODUCTS ============
export const getProducts = (search = '') => 
  api.get(`/products?search=${search}`);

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

export default api;