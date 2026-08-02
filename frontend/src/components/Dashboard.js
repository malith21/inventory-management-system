import React, { useState, useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { getDashboardStats } from '../api';

function Dashboard() {
  const [stats, setStats] = useState({
    totalCustomers: 0,
    totalProducts: 0,
    totalStock: 0,
    totalTransactions: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    setLoading(true);
    const data = await getDashboardStats();
    setStats(data);
    setLoading(false);
  };

  const statCards = [
    { 
      icon: 'fa-users', 
      label: 'Total Customers', 
      value: stats.totalCustomers,
      color: 'primary'
    },
    { 
      icon: 'fa-boxes', 
      label: 'Total Products', 
      value: stats.totalProducts,
      color: 'success'
    },
    { 
      icon: 'fa-warehouse', 
      label: 'Total Stock', 
      value: stats.totalStock,
      color: 'warning'
    },
    { 
      icon: 'fa-exchange-alt', 
      label: 'Total Transactions', 
      value: stats.totalTransactions,
      color: 'info'
    }
  ];

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <div className="spinner-modern"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">
            <i className="fas fa-chart-pie text-primary me-2"></i>
            Dashboard
          </h2>
          <p className="text-muted">Welcome back! Here's what's happening with your inventory.</p>
        </div>
        <button 
          className="btn btn-outline-secondary btn-modern"
          onClick={loadStats}
        >
          <i className="fas fa-sync-alt me-2"></i>
          Refresh
        </button>
      </div>

      <Row>
        {statCards.map((stat, index) => (
          <Col lg={3} md={6} key={index} className="mb-4">
            <div className="stat-card">
              <div className="d-flex align-items-center">
                <div className={`stat-icon stat-icon-${stat.color}`}>
                  <i className={`fas ${stat.icon}`}></i>
                </div>
                <div className="ms-3">
                  <div className="stat-number">{stat.value}</div>
                  <div className="stat-label">{stat.label}</div>
                </div>
              </div>
            </div>
          </Col>
        ))}
      </Row>

      <Row>
        <Col md={6} className="mb-4">
          <div className="card-modern">
            <div className="card-header">
              <i className="fas fa-clock text-primary me-2"></i>
              Quick Actions
            </div>
            <div className="card-body">
              <div className="d-grid gap-2">
                <button 
                  className="btn-modern btn-modern-primary"
                  onClick={() => window.location.href = '/customers'}
                >
                  <i className="fas fa-user-plus me-2"></i>
                  Add New Customer
                </button>
                <button 
                  className="btn-modern btn-modern-success"
                  onClick={() => window.location.href = '/products'}
                >
                  <i className="fas fa-box me-2"></i>
                  Add New Product
                </button>
                <button 
                  className="btn-modern btn-modern-warning"
                  onClick={() => window.location.href = '/stock'}
                >
                  <i className="fas fa-truck me-2"></i>
                  Manage Stock
                </button>
              </div>
            </div>
          </div>
        </Col>

        <Col md={6} className="mb-4">
          <div className="card-modern">
            <div className="card-header">
              <i className="fas fa-info-circle text-primary me-2"></i>
              System Status
            </div>
            <div className="card-body">
              <div className="d-flex justify-content-between py-2">
                <span className="text-muted">Database</span>
                <span className="badge-modern badge-modern-success">
                  <i className="fas fa-check-circle me-1"></i>
                  Connected
                </span>
              </div>
              <div className="d-flex justify-content-between py-2 border-top">
                <span className="text-muted">Server</span>
                <span className="badge-modern badge-modern-success">
                  <i className="fas fa-check-circle me-1"></i>
                  Running
                </span>
              </div>
              <div className="d-flex justify-content-between py-2 border-top">
                <span className="text-muted">Total Records</span>
                <span className="fw-bold">{stats.totalCustomers + stats.totalProducts}</span>
              </div>
            </div>
          </div>
        </Col>
      </Row>
    </div>
  );
}

export default Dashboard;