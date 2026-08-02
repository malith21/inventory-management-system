import React from 'react';
import { Form, Button, Modal } from 'react-bootstrap';
import { createCustomer, updateCustomer } from '../api';

const CustomerForm = ({ show, onClose, customer, onSuccess }) => {
  const [formData, setFormData] = React.useState({
    full_name: '',
    email: '',
    phone_number: '',
    address: ''
  });
  const [loading, setLoading] = React.useState(false);
  const [errors, setErrors] = React.useState({});

  React.useEffect(() => {
    if (customer) {
      setFormData({
        full_name: customer.full_name || '',
        email: customer.email || '',
        phone_number: customer.phone_number || '',
        address: customer.address || ''
      });
    } else {
      setFormData({
        full_name: '',
        email: '',
        phone_number: '',
        address: ''
      });
    }
  }, [customer, show]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.full_name.trim()) newErrors.full_name = 'Full name is required';
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }
    if (!formData.phone_number.trim()) {
      newErrors.phone_number = 'Phone number is required';
    } else if (!/^[0-9]{10}$/.test(formData.phone_number)) {
      newErrors.phone_number = 'Please enter a valid 10-digit phone number';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      if (customer) {
        await updateCustomer(customer.id, formData);
      } else {
        await createCustomer(formData);
      }
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error saving customer:', error);
      alert(error.response?.data?.error || 'Failed to save customer');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal show={show} onHide={onClose} centered>
      <Modal.Header closeButton className="border-0">
        <Modal.Title className="fw-bold">
          <i className="fas fa-user me-2 text-primary"></i>
          {customer ? 'Edit Customer' : 'Add New Customer'}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Form onSubmit={handleSubmit} className="form-modern">
          <Form.Group className="mb-3">
            <Form.Label className="fw-semibold">
              <i className="fas fa-user me-1 text-muted"></i> Full Name *
            </Form.Label>
            <Form.Control
              type="text"
              name="full_name"
              placeholder="Enter full name"
              value={formData.full_name}
              onChange={handleChange}
              className={errors.full_name ? 'is-invalid' : ''}
              required
            />
            {errors.full_name && (
              <Form.Text className="text-danger">{errors.full_name}</Form.Text>
            )}
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label className="fw-semibold">
              <i className="fas fa-envelope me-1 text-muted"></i> Email *
            </Form.Label>
            <Form.Control
              type="email"
              name="email"
              placeholder="Enter email address"
              value={formData.email}
              onChange={handleChange}
              className={errors.email ? 'is-invalid' : ''}
              required
            />
            {errors.email && (
              <Form.Text className="text-danger">{errors.email}</Form.Text>
            )}
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label className="fw-semibold">
              <i className="fas fa-phone me-1 text-muted"></i> Phone Number *
            </Form.Label>
            <Form.Control
              type="tel"
              name="phone_number"
              placeholder="0712345678"
              value={formData.phone_number}
              onChange={handleChange}
              className={errors.phone_number ? 'is-invalid' : ''}
              required
            />
            {errors.phone_number && (
              <Form.Text className="text-danger">{errors.phone_number}</Form.Text>
            )}
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label className="fw-semibold">
              <i className="fas fa-map-marker-alt me-1 text-muted"></i> Address
            </Form.Label>
            <Form.Control
              as="textarea"
              name="address"
              rows={3}
              placeholder="Enter address"
              value={formData.address}
              onChange={handleChange}
            />
          </Form.Group>

          <div className="d-flex gap-2 mt-4">
            <Button
              type="submit"
              variant="primary"
              className="btn-modern btn-modern-primary flex-grow-1"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" />
                  Saving...
                </>
              ) : (
                <>
                  <i className="fas fa-save me-2"></i>
                  {customer ? 'Update Customer' : 'Create Customer'}
                </>
              )}
            </Button>
            <Button
              variant="secondary"
              className="btn-modern"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
          </div>
        </Form>
      </Modal.Body>
    </Modal>
  );
};

export default CustomerForm;