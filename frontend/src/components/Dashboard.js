import React, { useState, useEffect } from 'react';
import { Card, Row, Col } from 'react-bootstrap';
import { getCustomers, getProducts, getTransactionHistory } from '../api';

function Dashboard() {
  const [stats, setStats] = useState({
    totalCustomers: 0,
    totalProducts: 0,
    totalStock: 0,
    totalTransactions: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [customersRes, productsRes, transactionsRes] = await Promise.all([
        getCustomers(),
        getProducts(),
        getTransactionHistory()
      ]);

      const customers = customersRes.data.data || [];
      const products = productsRes.data.data || [];
      const transactions = transactionsRes.data.data || [];

      const totalStock = products.reduce((sum, p) => sum + p.available_quantity, 0);

      setStats({
        totalCustomers: customers.length,
        totalProducts: products.length,
        totalStock: totalStock,
        totalTransactions: transactions.length
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center mt-5">Loading dashboard...</div>;
  }

  return (
    <div>
      <h2 className="mb-4">📊 Dashboard</h2>
      <Row>
        <Col md={3}>
          <Card className="text-center bg-primary text-white">
            <Card.Body>
              <Card.Title>👥 Total Customers</Card.Title>
              <Card.Text style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>
                {stats.totalCustomers}
              </Card.Text>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center bg-success text-white">
            <Card.Body>
              <Card.Title>📦 Total Products</Card.Title>
              <Card.Text style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>
                {stats.totalProducts}
              </Card.Text>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center bg-warning text-white">
            <Card.Body>
              <Card.Title>📊 Total Stock</Card.Title>
              <Card.Text style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>
                {stats.totalStock}
              </Card.Text>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center bg-info text-white">
            <Card.Body>
              <Card.Title>🔄 Transactions</Card.Title>
              <Card.Text style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>
                {stats.totalTransactions}
              </Card.Text>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
}

export default Dashboard;