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

            db.serialize(() => {
                // Enable WAL mode for better concurrent performance
                db.run('PRAGMA journal_mode=WAL');

                // Customers table
                db.run(`
                    CREATE TABLE IF NOT EXISTS customers (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        full_name TEXT NOT NULL,
                        email TEXT NOT NULL,
                        phone_number TEXT NOT NULL,
                        address TEXT,
                        synced INTEGER DEFAULT 0,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
                    )
                `);

                // Products table
                db.run(`
                    CREATE TABLE IF NOT EXISTS products (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        product_name TEXT NOT NULL,
                        category TEXT NOT NULL,
                        unit_price REAL NOT NULL,
                        available_quantity INTEGER DEFAULT 0,
                        synced INTEGER DEFAULT 0,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
                    )
                `);

                // Transactions table
                db.run(`
                    CREATE TABLE IF NOT EXISTS transactions (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        product_id INTEGER NOT NULL,
                        transaction_type TEXT NOT NULL,
                        quantity INTEGER NOT NULL,
                        notes TEXT,
                        synced INTEGER DEFAULT 0,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                    )
                `);

                // Sync queue (stores actions to push to RabbitMQ when online)
                db.run(`
                    CREATE TABLE IF NOT EXISTS sync_queue (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        entity_type TEXT NOT NULL,
                        action TEXT NOT NULL,
                        data TEXT NOT NULL,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                    )
                `, (err) => {
                    if (err) {
                        reject(err);
                    } else {
                        resolve(db);
                    }
                });
            });
        });
    });
};

// ============ HELPER ============
const run = (sql, params = []) => {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function (err) {
            if (err) reject(err);
            else resolve({ lastID: this.lastID, changes: this.changes });
        });
    });
};

const all = (sql, params = []) => {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
};

const get = (sql, params = []) => {
    return new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });
};

// ============ CUSTOMER OPERATIONS ============

const getCustomers = () => all('SELECT * FROM customers ORDER BY id DESC');

const getCustomerById = (id) => get('SELECT * FROM customers WHERE id = ?', [id]);

const createCustomer = async (customer) => {
    const { full_name, email, phone_number, address } = customer;
    const result = await run(
        'INSERT INTO customers (full_name, email, phone_number, address, synced) VALUES (?, ?, ?, ?, 0)',
        [full_name, email, phone_number, address]
    );
    const newCustomer = { id: result.lastID, full_name, email, phone_number, address, synced: 0 };

    // Add to sync queue
    await addToSyncQueue('customer', 'create', newCustomer);
    return newCustomer;
};

const updateCustomer = async (id, customer) => {
    const { full_name, email, phone_number, address } = customer;
    await run(
        'UPDATE customers SET full_name=?, email=?, phone_number=?, address=?, synced=0, updated_at=CURRENT_TIMESTAMP WHERE id=?',
        [full_name, email, phone_number, address, id]
    );
    const updated = { id, full_name, email, phone_number, address, synced: 0 };
    await addToSyncQueue('customer', 'update', updated);
    return updated;
};

const deleteCustomer = async (id) => {
    await run('DELETE FROM customers WHERE id = ?', [id]);
    await addToSyncQueue('customer', 'delete', { id });
    return { deleted: true, id };
};

const clearCustomers = () => run('DELETE FROM customers');

const bulkInsertCustomers = async (customers) => {
    await clearCustomers();
    for (const c of customers) {
        await run(
            'INSERT OR REPLACE INTO customers (id, full_name, email, phone_number, address, synced) VALUES (?, ?, ?, ?, ?, 1)',
            [c.id, c.full_name || c.FullName, c.email || c.Email, c.phone_number || c.PhoneNumber, c.address || c.Address]
        );
    }
};

const getPendingCustomers = () => all('SELECT * FROM customers WHERE synced = 0');

const markCustomerSynced = (id) => run('UPDATE customers SET synced=1 WHERE id=?', [id]);

// ============ PRODUCT OPERATIONS ============

const getProducts = () => all('SELECT * FROM products ORDER BY id DESC');

const getProductById = (id) => get('SELECT * FROM products WHERE id = ?', [id]);

const createProduct = async (product) => {
    const { product_name, category, unit_price, available_quantity } = product;
    const result = await run(
        'INSERT INTO products (product_name, category, unit_price, available_quantity, synced) VALUES (?, ?, ?, ?, 0)',
        [product_name, category, unit_price, available_quantity || 0]
    );
    const newProduct = { id: result.lastID, product_name, category, unit_price, available_quantity: available_quantity || 0, synced: 0 };
    await addToSyncQueue('product', 'create', newProduct);
    return newProduct;
};

const updateProduct = async (id, product) => {
    const { product_name, category, unit_price, available_quantity } = product;
    await run(
        'UPDATE products SET product_name=?, category=?, unit_price=?, available_quantity=?, synced=0, updated_at=CURRENT_TIMESTAMP WHERE id=?',
        [product_name, category, unit_price, available_quantity, id]
    );
    const updated = { id, product_name, category, unit_price, available_quantity, synced: 0 };
    await addToSyncQueue('product', 'update', updated);
    return updated;
};

const deleteProduct = async (id) => {
    await run('DELETE FROM products WHERE id = ?', [id]);
    await addToSyncQueue('product', 'delete', { id });
    return { deleted: true, id };
};

const clearProducts = () => run('DELETE FROM products');

const bulkInsertProducts = async (products) => {
    await clearProducts();
    for (const p of products) {
        await run(
            'INSERT OR REPLACE INTO products (id, product_name, category, unit_price, available_quantity, synced) VALUES (?, ?, ?, ?, ?, 1)',
            [p.id, p.product_name || p.ProductName, p.category || p.Category, p.unit_price || p.UnitPrice, p.available_quantity || p.AvailableQuantity || 0]
        );
    }
};

const getPendingProducts = () => all('SELECT * FROM products WHERE synced = 0');

const markProductSynced = (id) => run('UPDATE products SET synced=1 WHERE id=?', [id]);

// ============ TRANSACTION OPERATIONS ============

const getTransactions = () => all('SELECT * FROM transactions ORDER BY id DESC');

const createTransaction = async (transaction) => {
    const { product_id, transaction_type, quantity, notes } = transaction;
    const result = await run(
        'INSERT INTO transactions (product_id, transaction_type, quantity, notes, synced) VALUES (?, ?, ?, ?, 0)',
        [product_id, transaction_type, quantity, notes || '']
    );
    const newTx = { id: result.lastID, product_id, transaction_type, quantity, notes: notes || '', synced: 0 };
    await addToSyncQueue('transaction', 'create', newTx);

    // Update product quantity in SQLite
    if (transaction_type === 'IN') {
        await run('UPDATE products SET available_quantity = available_quantity + ? WHERE id = ?', [quantity, product_id]);
    } else if (transaction_type === 'OUT') {
        await run('UPDATE products SET available_quantity = available_quantity - ? WHERE id = ?', [quantity, product_id]);
    }
    return newTx;
};

const clearTransactions = () => run('DELETE FROM transactions');

const bulkInsertTransactions = async (transactions) => {
    await clearTransactions();
    for (const t of transactions) {
        await run(
            'INSERT OR REPLACE INTO transactions (id, product_id, transaction_type, quantity, notes, synced) VALUES (?, ?, ?, ?, ?, 1)',
            [t.id, t.product_id || t.ProductID, t.transaction_type || t.TransactionType, t.quantity || t.Quantity, t.notes || t.Notes || '', 1]
        );
    }
};

const getPendingTransactions = () => all('SELECT * FROM transactions WHERE synced = 0');

// ============ SYNC QUEUE ============

const addToSyncQueue = (entityType, action, data) => {
    return run(
        'INSERT INTO sync_queue (entity_type, action, data) VALUES (?, ?, ?)',
        [entityType, action, JSON.stringify(data)]
    );
};

const getSyncQueue = async () => {
    const rows = await all('SELECT * FROM sync_queue ORDER BY id ASC');
    return rows.map(row => ({ ...row, data: JSON.parse(row.data) }));
};

const removeFromSyncQueue = (id) => run('DELETE FROM sync_queue WHERE id = ?', [id]);

const clearSyncQueue = () => run('DELETE FROM sync_queue');

const getSyncQueueCount = async () => {
    const row = await get('SELECT COUNT(*) as count FROM sync_queue');
    return row ? row.count : 0;
};

module.exports = {
    initDatabase,
    // Customers
    getCustomers,
    getCustomerById,
    createCustomer,
    updateCustomer,
    deleteCustomer,
    clearCustomers,
    bulkInsertCustomers,
    getPendingCustomers,
    markCustomerSynced,
    // Products
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
    clearProducts,
    bulkInsertProducts,
    getPendingProducts,
    markProductSynced,
    // Transactions
    getTransactions,
    createTransaction,
    clearTransactions,
    bulkInsertTransactions,
    getPendingTransactions,
    // Sync Queue
    addToSyncQueue,
    getSyncQueue,
    removeFromSyncQueue,
    clearSyncQueue,
    getSyncQueueCount,
};