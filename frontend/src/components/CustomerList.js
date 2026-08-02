import React, { useState, useEffect, useCallback } from 'react';
import { Table, Button, InputGroup, Form } from 'react-bootstrap';
import { getCustomers, deleteCustomer } from '../api';
import CustomerForm from './CustomerForm';
import Toast from './Toast';

function CustomerList() {
  const [customers, setCustomers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [toast, setToast] = useState(null);

  // Wrap loadCustomers with useCallback
  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getCustomers(searchTerm);
      console.log('Customers Response:', response.data); // Debug
      setCustomers(response.data.data || []);
    } catch (error) {
      console.error('Error loading customers:', error);
      showToast('error', 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  }, [searchTerm]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]); // Add loadCustomers to dependency array

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this customer?')) return;
    try {
      await deleteCustomer(id);
      await loadCustomers();
      showToast('success', 'Customer deleted successfully!');
    } catch (error) {
      showToast('error', 'Failed to delete customer');
    }
  };

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  return (
    <div>
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}

      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="fw-bold">
          <i className="fas fa-users text-primary me-2"></i>
          Customer Management
        </h2>
        <Button
          className="btn-modern btn-modern-primary"
          onClick={() => {
            setEditingCustomer(null);
            setShowForm(true);
          }}
        >
          <i className="fas fa-plus me-2"></i>
          Add Customer
        </Button>
      </div>

      <div className="card-modern mb-4">
        <div className="card-body">
          <InputGroup>
            <InputGroup.Text className="bg-white border-end-0">
              <i className="fas fa-search text-muted"></i>
            </InputGroup.Text>
            <Form.Control
              placeholder="Search by name, email or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="border-start-0"
            />
            {searchTerm && (
              <Button
                variant="outline-secondary"
                onClick={() => setSearchTerm('')}
              >
                <i className="fas fa-times"></i>
              </Button>
            )}
          </InputGroup>
        </div>
      </div>

      <div className="card-modern">
        <div className="table-responsive">
          <Table className="table-modern mb-0">
            <thead>
              <tr>
                <th>#</th>
                <th>Full Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Address</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center py-4">
                    <div className="spinner-modern mx-auto"></div>
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-4 text-muted">
                    <i className="fas fa-users fa-3x d-block mb-3 opacity-25"></i>
                    No customers found
                  </td>
                </tr>
              ) : (
                customers.map((customer, index) => (
                  <tr key={customer.id}>
                    <td>{index + 1}</td>
                    <td className="fw-semibold">{customer.full_name}</td>
                    <td>{customer.email}</td>
                    <td>{customer.phone_number}</td>
                    <td>{customer.address || '-'}</td>
                    <td className="text-center">
                      <Button
                        variant="warning"
                        size="sm"
                        className="me-2 btn-modern"
                        onClick={() => {
                          setEditingCustomer(customer);
                          setShowForm(true);
                        }}
                      >
                        <i className="fas fa-edit"></i>
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        className="btn-modern"
                        onClick={() => handleDelete(customer.id)}
                      >
                        <i className="fas fa-trash"></i>
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </div>
      </div>

      <CustomerForm
        show={showForm}
        onClose={() => {
          setShowForm(false);
          setEditingCustomer(null);
        }}
        customer={editingCustomer}
        onSuccess={() => {
          loadCustomers();
          showToast('success', `Customer ${editingCustomer ? 'updated' : 'created'} successfully!`);
        }}
      />
    </div>
  );
}

export default CustomerList;