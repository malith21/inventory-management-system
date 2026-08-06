const sqlite3 = require('sqlite3').verbose();
const { app } = require('electron');
const path = require('path');

let db = null;

// Get database path
const getDbPath = () => {
    const userDataPath = app.getPath('userData');
    return path.join(userDataPath, 'inventory.db');
};

// Initialize SQLite
const initDatabase = () => {
    return new Promise((resolve, reject) => {
        const dbPath = getDbPath();
        
        db = new sqlite3.Database(dbPath, (err) => {
            if (err) {
                console.error('❌ Failed to open database:', err);
                reject(err);
                return;
            }
            console.log('✅ SQLite database opened:', dbPath);
            
            // Create tables
            db.run(`
                CREATE TABLE IF NOT EXISTS customers (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    full_name TEXT NOT NULL,
                    email TEXT UNIQUE NOT NULL,
                    phone_number TEXT NOT NULL,
                    address TEXT,
                    synced INTEGER DEFAULT 0,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);

            db.run(`
                CREATE TABLE IF NOT EXISTS products (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    product_name TEXT NOT NULL,
                    category TEXT NOT NULL,
                    unit_price REAL NOT NULL,
                    available_quantity INTEGER DEFAULT 0,
                    synced INTEGER DEFAULT 0,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);

            resolve(db);
        });
    });
};

// ============ CUSTOMER OPERATIONS ============
const getCustomers = () => {
    return new Promise((resolve, reject) => {
        db.all('SELECT * FROM customers ORDER BY id DESC', (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
};

const createCustomer = (customer) => {
    return new Promise((resolve, reject) => {
        const { full_name, email, phone_number, address } = customer;
        db.run(
            'INSERT INTO customers (full_name, email, phone_number, address, synced) VALUES (?, ?, ?, ?, 0)',
            [full_name, email, phone_number, address],
            function(err) {
                if (err) reject(err);
                else resolve({ id: this.lastID, ...customer, synced: 0 });
            }
        );
    });
};

const updateCustomer = (id, customer) => {
    return new Promise((resolve, reject) => {
        const { full_name, email, phone_number, address } = customer;
        db.run(
            'UPDATE customers SET full_name = ?, email = ?, phone_number = ?, address = ?, synced = 0 WHERE id = ?',
            [full_name, email, phone_number, address, id],
            function(err) {
                if (err) reject(err);
                else resolve({ id, ...customer, synced: 0 });
            }
        );
    });
};

const deleteCustomer = (id) => {
    return new Promise((resolve, reject) => {
        db.run('DELETE FROM customers WHERE id = ?', [id], function(err) {
            if (err) reject(err);
            else resolve({ deleted: true, id });
        });
    });
};

const getPendingCustomers = () => {
    return new Promise((resolve, reject) => {
        db.all('SELECT * FROM customers WHERE synced = 0', (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
};

const markCustomerSynced = (id) => {
    return new Promise((resolve, reject) => {
        db.run('UPDATE customers SET synced = 1 WHERE id = ?', [id], function(err) {
            if (err) reject(err);
            else resolve({ synced: true, id });
        });
    });
};

// ============ PRODUCTS ============
const getProducts = () => {
    return new Promise((resolve, reject) => {
        db.all('SELECT * FROM products ORDER BY id DESC', (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
};

const createProduct = (product) => {
    return new Promise((resolve, reject) => {
        const { product_name, category, unit_price, available_quantity } = product;
        db.run(
            'INSERT INTO products (product_name, category, unit_price, available_quantity, synced) VALUES (?, ?, ?, ?, 0)',
            [product_name, category, unit_price, available_quantity],
            function(err) {
                if (err) reject(err);
                else resolve({ id: this.lastID, ...product, synced: 0 });
            }
        );
    });
};

module.exports = {
    initDatabase,
    getCustomers,
    createCustomer,
    updateCustomer,
    deleteCustomer,
    getPendingCustomers,
    markCustomerSynced,
    getProducts,
    createProduct
};