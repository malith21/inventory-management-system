import React, { useEffect, useState } from 'react';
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
import { isAuthenticated, logout, getCurrentUser } from './api';

// Check if running in Electron
const isElectron = () => {
    return window && window.process && window.process.type === 'renderer';
};

// Private Route Component
const PrivateRoute = ({ children }) => {
    return isAuthenticated() ? children : <Navigate to="/login" />;
};

function App() {
    const [isDesktop, setIsDesktop] = useState(false);
    const [version, setVersion] = useState('');

    useEffect(() => {
        // Check if running in Electron
        if (isElectron()) {
            setIsDesktop(true);
            // Get version from Electron
            if (window.electronAPI) {
                window.electronAPI.getVersion().then(v => setVersion(v));
            }
        }
    }, []);

    const user = getCurrentUser();

    return (
        <Router>
            <div className="App">
                {/* Electron Indicator */}
                {isDesktop && (
                    <div style={{
                        background: '#2d2d2d',
                        color: '#fff',
                        padding: '4px 12px',
                        fontSize: '11px',
                        textAlign: 'center',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                    }}>
                        <span>📱 Desktop App v{version}</span>
                        <span>
                            <kbd>Ctrl+R</kbd> Reload | <kbd>Ctrl+Shift+I</kbd> DevTools
                        </span>
                    </div>
                )}

                {/* Navbar - Only show when authenticated */}
                {isAuthenticated() && (
                    <Navbar bg="dark" variant="dark" expand="lg" className="navbar-custom">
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
                        {/* Public Routes */}
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        
                        {/* Private Routes */}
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