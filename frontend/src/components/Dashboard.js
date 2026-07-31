import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Spinner, Alert } from 'react-bootstrap';
import { getDashboardStats } from '../api';

function Dashboard() {
  const [stats, setStats] = useState({
    totalCustomers: 0,
    totalProducts: 0,
    totalStock: 0,
    totalTransactions: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getDashboardStats();
      setStats(data);
    } catch (err) {
      console.error('Error loading dashboard stats:', err);
      setError('Failed to load dashboard statistics. Please refresh the page.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center mt-5">
        <Spinner animation="border" variant="primary" />
        <p className="mt-2">Loading dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="danger" className="mt-3">
        <Alert.Heading>Error Loading Dashboard</Alert.Heading>
        <p>{error}</p>
        <button className="btn btn-primary" onClick={loadStats}>
          Retry
        </button>
      </Alert>
    );
  }

  const statCards = [
    {
      title: '👥 Total Customers',
      value: stats.totalCustomers,
      color: 'primary',
      icon: '👥'
    },
    {
      title: '📦 Total Products',
      value: stats.totalProducts,
      color: 'success',
      icon: '📦'
    },
    {
      title: '📊 Total Stock',
      value: stats.totalStock,
      color: 'warning',
      icon: '📊'
    },
    {
      title: '🔄 Total Transactions',
      value: stats.totalTransactions,
      color: 'info',
      icon: '🔄'
    }
  ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>📊 Dashboard</h2>
        <button 
          className="btn btn-outline-secondary btn-sm" 
          onClick={loadStats}
          disabled={loading}
        >
          🔄 Refresh
        </button>
      </div>

      <Row>
        {statCards.map((stat, index) => (
          <Col md={3} key={index} className="mb-3">
            <Card 
              className={`text-center bg-${stat.color} text-white h-100`}
              style={{ 
                borderRadius: '12px',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                transition: 'transform 0.2s',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-5px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <Card.Body>
                <div style={{ fontSize: '2.5rem' }}>{stat.icon}</div>
                <Card.Title className="mt-2" style={{ fontSize: '0.9rem', opacity: 0.9 }}>
                  {stat.title}
                </Card.Title>
                <Card.Text style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>
                  {stat.value}
                </Card.Text>
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Recent Activity Section */}
      <Row className="mt-4">
        <Col md={6}>
          <Card>
            <Card.Header>
              <h5 className="mb-0">📈 Quick Stats</h5>
            </Card.Header>
            <Card.Body>
              <div className="d-flex justify-content-between mb-2">
                <span>Total Customers</span>
                <strong>{stats.totalCustomers}</strong>
              </div>
              <div className="d-flex justify-content-between mb-2">
                <span>Total Products</span>
                <strong>{stats.totalProducts}</strong>
              </div>
              <div className="d-flex justify-content-between mb-2">
                <span>Total Stock</span>
                <strong>{stats.totalStock}</strong>
              </div>
              <div className="d-flex justify-content-between">
                <span>Total Transactions</span>
                <strong>{stats.totalTransactions}</strong>
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col md={6}>
          <Card>
            <Card.Header>
              <h5 className="mb-0">💡 Quick Actions</h5>
            </Card.Header>
            <Card.Body>
              <div className="d-grid gap-2">
                <button 
                  className="btn btn-primary"
                  onClick={() => window.location.href = '/customers'}
                >
                  ➕ Add New Customer
                </button>
                <button 
                  className="btn btn-success"
                  onClick={() => window.location.href = '/products'}
                >
                  ➕ Add New Product
                </button>
                <button 
                  className="btn btn-warning"
                  onClick={() => window.location.href = '/stock'}
                >
                  📦 Manage Stock
                </button>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Footer */}
      <div className="text-center text-muted mt-4">
        <small>
          Last updated: {new Date().toLocaleString()}
        </small>
      </div>
    </div>
  );
}

export default Dashboard;