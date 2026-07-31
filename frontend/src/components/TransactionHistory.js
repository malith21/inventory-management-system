import React, { useState, useEffect } from 'react';
import { Table, Badge } from 'react-bootstrap';
import { getTransactionHistory } from '../api';

function TransactionHistory() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = async () => {
    try {
      const response = await getTransactionHistory();
      setTransactions(response.data.data || []);
    } catch (error) {
      console.error('Error loading transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center mt-5">Loading transactions...</div>;
  }

  return (
    <div>
      <h2 className="mb-4">📜 Transaction History</h2>
      <Table striped bordered hover responsive>
        <thead>
          <tr>
            <th>ID</th>
            <th>Product</th>
            <th>Type</th>
            <th>Quantity</th>
            <th>Date & Time</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => (
            <tr key={transaction.id}>
              <td>{transaction.id}</td>
              <td>
                {transaction.product ? transaction.product.product_name : 'N/A'}
                <br />
                <small className="text-muted">
                  {transaction.product ? transaction.product.category : ''}
                </small>
              </td>
              <td>
                <Badge bg={transaction.transaction_type === 'IN' ? 'success' : 'danger'}>
                  {transaction.transaction_type === 'IN' ? '📥 Stock In' : '📤 Stock Out'}
                </Badge>
              </td>
              <td>{transaction.quantity}</td>
              <td>{new Date(transaction.created_at).toLocaleString()}</td>
            </tr>
          ))}
          {transactions.length === 0 && (
            <tr>
              <td colSpan="5" className="text-center">No transactions found</td>
            </tr>
          )}
        </tbody>
      </Table>
    </div>
  );
}

export default TransactionHistory;