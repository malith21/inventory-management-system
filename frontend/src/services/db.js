/**
 * db.js - Offline Storage Stub
 *
 * 🖥️ ELECTRON mode: All offline storage is handled via SQLite through
 *    window.electronAPI (IPC bridge to main process → electron/database.js)
 *    This file is NOT used in Electron mode.
 *
 * 🌐 WEB mode: No offline storage needed.
 *    All data goes directly to PostgreSQL via the backend API.
 *    This file is also NOT used in Web mode.
 *
 * This file is kept as a stub to avoid import errors in case
 * any component still references it.
 */

// Stub exports - not used in either mode
export const initDB = async () => null;
export const getOfflineCustomers = async () => [];
export const saveCustomerOffline = async () => null;
export const updateCustomerOffline = async () => null;
export const deleteCustomerOffline = async () => null;
export const markCustomerSynced = async () => null;
export const getOfflineProducts = async () => [];
export const saveProductOffline = async () => null;
export const addToOfflineQueue = async () => null;
export const getOfflineQueue = async () => [];
export const removeFromOfflineQueue = async () => null;
export const syncOfflineData = async () => ({ synced: 0, message: 'No-op' });