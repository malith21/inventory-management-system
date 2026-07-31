import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import { Navbar, Nav, Container, Button } from 'react-bootstrap';

import Dashboard from './components/Dashboard';
import CustomerList from './components/CustomerList';
import ProductList from './components/ProductList';
import StockManagement from './components/StockManagement';
import TransactionHistory from './components/TransactionHistory';
import Login from './components/Login';
import Register from './components/Register';
import { isAuthenticated, logout, getCurrentUser } from './api';

// Private Route Component
const PrivateRoute = ({ children }) => {
  return isAuthenticated() ? children : <Navigate to="/login" />;
};

function App() {
  const user = getCurrentUser();

  return (
    <Router>
      <div className="App">
        {/* Navbar - Only show when authenticated */}
        {isAuthenticated() && (
          <Navbar bg="dark" variant="dark" expand="lg">
            <Container>
              <Navbar.Brand as={Link} to="/">📦 Inventory Management</Navbar.Brand>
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