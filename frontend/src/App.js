import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import { Navbar, Nav, Container, Button, Toast } from 'react-bootstrap';

import Dashboard from './components/Dashboard';
import CustomerList from './components/CustomerList';
import ProductList from './components/ProductList';
import StockManagement from './components/StockManagement';
import TransactionHistory from './components/TransactionHistory';
import Login from './components/Login';
import Register from './components/Register';
import { isAuthenticated, logout, getCurrentUser, syncData, isOnline, getOfflineQueueStatus } from './api';

const PrivateRoute = ({ children }) => {
    return isAuthenticated() ? children : <Navigate to="/login" />;
};

function App() {
    const [syncMessage, setSyncMessage] = useState('');
    const [showToast, setShowToast] = useState(false);
    const [toastType, setToastType] = useState('success');
    const [offlineCount, setOfflineCount] = useState(0);
    const [isConnected, setIsConnected] = useState(true);

    useEffect(() => {
        checkOfflineStatus();
        checkConnectionStatus();
        
        const handleOnline = () => {
            setIsConnected(true);
            checkAndSync();
            setSyncMessage('🔄 Online! Syncing data...');
            setToastType('success');
            setShowToast(true);
            setTimeout(() => setShowToast(false), 5000);
        };

        const handleOffline = () => {
            setIsConnected(false);
            setSyncMessage('📶 Offline - Data will be saved locally');
            setToastType('warning');
            setShowToast(true);
            setTimeout(() => setShowToast(false), 5000);
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        const interval = setInterval(() => {
            checkOfflineStatus();
            checkConnectionStatus();
        }, 30000);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
            clearInterval(interval);
        };
    }, []);

    const checkConnectionStatus = async () => {
        const online = await isOnline();
        setIsConnected(online);
    };

    const checkOfflineStatus = async () => {
        try {
            const status = await getOfflineQueueStatus();
            setOfflineCount(status.queueLength || 0);
        } catch (error) {
            console.error('Error checking offline status:', error);
        }
    };

    const checkAndSync = async () => {
        const online = await isOnline();
        if (online) {
            const result = await syncData();
            if (result.synced > 0) {
                setSyncMessage(`✅ ${result.message}`);
                setToastType('success');
                setShowToast(true);
                setTimeout(() => setShowToast(false), 5000);
                checkOfflineStatus();
            }
        }
    };

    const user = getCurrentUser();

    return (
        <Router>
            <div className="App">
                {/* Connection Status Bar */}
                <div style={{
                    background: isConnected ? '#28a745' : '#dc3545',
                    color: '#fff',
                    padding: '4px 12px',
                    textAlign: 'center',
                    fontSize: '12px',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: '10px'
                }}>
                    <span>
                        {isConnected ? '🟢 Online' : '🔴 Offline'}
                    </span>
                    {!isConnected && (
                        <span> - Data will be saved locally</span>
                    )}
                    {isConnected && offlineCount > 0 && (
                        <span> - {offlineCount} items pending sync</span>
                    )}
                </div>

                {/* Pending Sync Banner */}
                {offlineCount > 0 && isConnected && (
                    <div style={{
                        background: '#ffc107',
                        color: '#000',
                        padding: '4px 12px',
                        textAlign: 'center',
                        fontSize: '12px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                    }}>
                        <span>📶 {offlineCount} items pending sync</span>
                        <button 
                            onClick={checkAndSync}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}
                        >
                            🔄 Sync Now
                        </button>
                    </div>
                )}

                {/* Toast Notification */}
                <Toast 
                    show={showToast} 
                    onClose={() => setShowToast(false)}
                    style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}
                    bg={toastType === 'success' ? 'success' : toastType === 'warning' ? 'warning' : 'danger'}
                >
                    <Toast.Body className="text-white">
                        {syncMessage}
                    </Toast.Body>
                </Toast>

                {/* Navbar */}
                {isAuthenticated() && (
                    <Navbar bg="dark" variant="dark" expand="lg">
                        <Container>
                            <Navbar.Brand as={Link} to="/">
                                📦 Inventory Management
                            </Navbar.Brand>
                            <Navbar.Toggle aria-controls="basic-navbar-nav" />
                            <Navbar.Collapse id="basic-navbar-nav">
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
                        <Route path="/" element={
                            <PrivateRoute>
                                <Dashboard />
                            </PrivateRoute>
                        } />
                        <Route path="/customers" element={
                            <PrivateRoute>
                                <CustomerList />
                            </PrivateRoute>
                        } />
                        <Route path="/products" element={
                            <PrivateRoute>
                                <ProductList />
                            </PrivateRoute>
                        } />
                        <Route path="/stock" element={
                            <PrivateRoute>
                                <StockManagement />
                            </PrivateRoute>
                        } />
                        <Route path="/transactions" element={
                            <PrivateRoute>
                                <TransactionHistory />
                            </PrivateRoute>
                        } />
                    </Routes>
                </Container>
            </div>
        </Router>
    );
}

export default App;