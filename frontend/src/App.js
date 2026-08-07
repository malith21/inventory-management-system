import React, { useEffect, useState, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import { Navbar, Nav, Container, Button } from 'react-bootstrap';

import Dashboard from './components/Dashboard';
import CustomerList from './components/CustomerList';
import ProductList from './components/ProductList';
import StockManagement from './components/StockManagement';
import TransactionHistory from './components/TransactionHistory';
import Login from './components/Login';
import Register from './components/Register';
import {
    isAuthenticated, logout, getCurrentUser,
    syncData, isOnline, getOfflineQueueStatus, isElectron
} from './api';

const PrivateRoute = ({ children }) => {
    return isAuthenticated() ? children : <Navigate to="/login" />;
};

function App() {
    const [isConnected, setIsConnected] = useState(true);
    const [pendingCount, setPendingCount] = useState(0);
    const [syncStatus, setSyncStatus] = useState('');  // '', 'syncing', 'synced', 'error'
    const [toastMsg, setToastMsg] = useState(null);
    const electron = isElectron();

    const showToast = (msg, type = 'success', duration = 4000) => {
        setToastMsg({ msg, type });
        setTimeout(() => setToastMsg(null), duration);
    };

    const refreshStatus = useCallback(async () => {
        const online = await isOnline();
        setIsConnected(online);
        const { queueLength } = await getOfflineQueueStatus();
        setPendingCount(queueLength);
    }, []);

    const handleSync = useCallback(async () => {
        setSyncStatus('syncing');
        try {
            const result = await syncData();
            if (result.synced > 0) {
                showToast(`✅ ${result.synced} items synced to server`, 'success');
                await refreshStatus();
            } else {
                showToast('📦 Nothing to sync', 'info');
            }
            setSyncStatus('synced');
        } catch {
            setSyncStatus('error');
            showToast('❌ Sync failed', 'danger');
        }
        setTimeout(() => setSyncStatus(''), 3000);
    }, [refreshStatus]);

    useEffect(() => {
        refreshStatus();

        // Browser online/offline events
        const onOnline = async () => {
            setIsConnected(true);
            showToast('🟢 Back online! Syncing...', 'success');
            if (electron && pendingCount > 0) {
                await handleSync();
            }
        };
        const onOffline = () => {
            setIsConnected(false);
            showToast('🔴 Offline - data saved locally', 'warning');
        };

        window.addEventListener('online', onOnline);
        window.addEventListener('offline', onOffline);

        // Periodic check every 30 seconds
        const interval = setInterval(async () => {
            await refreshStatus();
        }, 30000);

        return () => {
            window.removeEventListener('online', onOnline);
            window.removeEventListener('offline', onOffline);
            clearInterval(interval);
        };
    }, [electron, pendingCount, handleSync, refreshStatus]);

    const user = getCurrentUser();

    // Status bar color
    const statusBg = isConnected ? '#0d6832' : '#b91c1c';
    const statusIcon = isConnected ? '🟢' : '🔴';
    const statusLabel = isConnected ? 'Online' : 'Offline';
    const modeLabel = electron ? '🖥️ Desktop App' : '🌐 Web';

    return (
        <Router>
            <div className="App">
                {/* ── Status Bar ── */}
                <div style={{
                    background: statusBg,
                    color: '#fff',
                    padding: '5px 16px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '12px',
                    fontWeight: '500',
                    letterSpacing: '0.3px',
                    transition: 'background 0.4s ease',
                }}>
                    <span>{statusIcon} {statusLabel} {!isConnected && '— Data saved locally'}</span>

                    <span style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                        <span style={{ opacity: 0.8 }}>{modeLabel}</span>

                        {/* Pending sync indicator (Electron only) */}
                        {electron && pendingCount > 0 && (
                            <span style={{
                                background: 'rgba(255,255,255,0.2)',
                                borderRadius: '12px',
                                padding: '2px 10px',
                            }}>
                                📤 {pendingCount} pending
                            </span>
                        )}

                        {/* Sync button (Electron only, when online and has pending) */}
                        {electron && isConnected && pendingCount > 0 && (
                            <button
                                onClick={handleSync}
                                disabled={syncStatus === 'syncing'}
                                style={{
                                    background: 'rgba(255,255,255,0.25)',
                                    border: '1px solid rgba(255,255,255,0.4)',
                                    color: '#fff',
                                    borderRadius: '8px',
                                    padding: '2px 10px',
                                    cursor: 'pointer',
                                    fontSize: '12px',
                                    fontWeight: '600',
                                }}
                            >
                                {syncStatus === 'syncing' ? '⏳ Syncing...' : '🔄 Sync Now'}
                            </button>
                        )}

                        {syncStatus === 'synced' && (
                            <span style={{ color: '#86efac' }}>✅ Synced</span>
                        )}
                    </span>
                </div>

                {/* ── Toast Notification ── */}
                {toastMsg && (
                    <div style={{
                        position: 'fixed',
                        top: '48px',
                        right: '20px',
                        zIndex: 9999,
                        background: toastMsg.type === 'success' ? '#166534'
                            : toastMsg.type === 'warning' ? '#854d0e'
                                : toastMsg.type === 'danger' ? '#991b1b'
                                    : '#1e3a5f',
                        color: '#fff',
                        padding: '12px 20px',
                        borderRadius: '10px',
                        boxShadow: '0 4px 20px rgba(0,0,0,0.35)',
                        fontSize: '14px',
                        fontWeight: '500',
                        animation: 'slideIn 0.3s ease',
                        maxWidth: '340px',
                    }}>
                        {toastMsg.msg}
                    </div>
                )}

                {/* ── Navbar ── */}
                {isAuthenticated() && (
                    <Navbar bg="dark" variant="dark" expand="lg">
                        <Container>
                            <Navbar.Brand as={Link} to="/">
                                📦 Inventory Management
                            </Navbar.Brand>
                            <Navbar.Toggle aria-controls="main-navbar" />
                            <Navbar.Collapse id="main-navbar">
                                <Nav className="me-auto">
                                    <Nav.Link as={Link} to="/">Dashboard</Nav.Link>
                                    <Nav.Link as={Link} to="/customers">Customers</Nav.Link>
                                    <Nav.Link as={Link} to="/products">Products</Nav.Link>
                                    <Nav.Link as={Link} to="/stock">Stock</Nav.Link>
                                    <Nav.Link as={Link} to="/transactions">Transactions</Nav.Link>
                                </Nav>
                                <Nav>
                                    <span className="navbar-text text-light me-3">
                                        Welcome, {user?.username || 'User'}
                                    </span>
                                    <Button variant="outline-light" size="sm" onClick={logout}>
                                        Logout
                                    </Button>
                                </Nav>
                            </Navbar.Collapse>
                        </Container>
                    </Navbar>
                )}

                <Container className="mt-4">
                    <Routes>
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
                        <Route path="/customers" element={<PrivateRoute><CustomerList /></PrivateRoute>} />
                        <Route path="/products" element={<PrivateRoute><ProductList /></PrivateRoute>} />
                        <Route path="/stock" element={<PrivateRoute><StockManagement /></PrivateRoute>} />
                        <Route path="/transactions" element={<PrivateRoute><TransactionHistory /></PrivateRoute>} />
                    </Routes>
                </Container>

                <style>{`
                    @keyframes slideIn {
                        from { opacity: 0; transform: translateX(20px); }
                        to   { opacity: 1; transform: translateX(0); }
                    }
                `}</style>
            </div>
        </Router>
    );
}

export default App;