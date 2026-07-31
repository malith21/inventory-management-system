import React, { useState, useEffect } from 'react';
import { Form, Button, Card, Row, Col, Alert, Table } from 'react-bootstrap';
import { getProducts, stockIn, stockOut } from '../api';

function StockManagement() {
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [transactionType, setTransactionType] = useState('IN');
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const response = await getProducts();
      setProducts(response.data.data || []);
    } catch (error) {
      console.error('Error loading products:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProduct) {
      setMessage({ type: 'danger', text: 'Please select a product' });
      return;
    }
    if (quantity < 1) {
      setMessage({ type: 'danger', text: 'Quantity must be at least 1' });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const data = {
        product_id: parseInt(selectedProduct),
        quantity: parseInt(quantity)
      };

      let response;
      if (transactionType === 'IN') {
        response = await stockIn(data);
      } else {
        response = await stockOut(data);
      }

      setMessage({
        type: 'success',
        text: `✅ Stock ${transactionType === 'IN' ? 'In' : 'Out'} successful!`
      });

      setQuantity(1);
      loadProducts();
    } catch (error) {
      setMessage({
        type: 'danger',
        text: error.response?.data?.error || 'Error processing stock transaction'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2 className="mb-4">📦 Stock Management</h2>

      <Row>
        <Col md={6}>
          <Card>
            <Card.Body>
              <Card.Title>🔄 Stock Transaction</Card.Title>
              {message && (
                <Alert variant={message.type} onClose={() => setMessage(null)} dismissible>
                  {message.text}
                </Alert>
              )}
              <Form onSubmit={handleSubmit}>
                <Form.Group className="mb-3">
                  <Form.Label>Transaction Type</Form.Label>
                  <div>
                    <Form.Check
                      inline
                      label="📥 Stock In"
                      type="radio"
                      value="IN"
                      checked={transactionType === 'IN'}
                      onChange={(e) => setTransactionType(e.target.value)}
                    />
                    <Form.Check
                      inline
                      label="📤 Stock Out"
                      type="radio"
                      value="OUT"
                      checked={transactionType === 'OUT'}
                      onChange={(e) => setTransactionType(e.target.value)}
                    />
                  </div>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Select Product</Form.Label>
                  <Form.Select
                    value={selectedProduct}
                    onChange={(e) => setSelectedProduct(e.target.value)}
                    required
                  >
                    <option value="">Choose a product...</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.product_name} (Stock: {product.available_quantity})
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Quantity</Form.Label>
                  <Form.Control
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(parseInt(e.target.value) || 0)}
                    required
                  />
                  {selectedProduct && transactionType === 'OUT' && (
                    <Form.Text className="text-muted">
                      Available stock: {products.find(p => p.id === parseInt(selectedProduct))?.available_quantity || 0}
                    </Form.Text>
                  )}
                </Form.Group>

                <Button type="submit" variant="primary" disabled={loading}>
                  {loading ? 'Processing...' : `🔄 Stock ${transactionType === 'IN' ? 'In' : 'Out'}`}
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>

        <Col md={6}>
          <Card>
            <Card.Body>
              <Card.Title>📊 Current Stock Levels</Card.Title>
              <Table striped bordered hover size="sm">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Stock</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product.id}>
                      <td>{product.product_name}</td>
                      <td>{product.category}</td>
                      <td>
                        <span className={`badge ${product.available_quantity > 10 ? 'bg-success' : product.available_quantity > 5 ? 'bg-warning' : 'bg-danger'}`}>
                          {product.available_quantity}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {products.length === 0 && (
                    <tr><td colSpan="3" className="text-center">No products available</td></tr>
                  )}
                </tbody>
              </Table>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
}

export default StockManagement;