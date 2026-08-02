import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Button, Card, Container, Alert } from 'react-bootstrap';
import { login } from '../api';
import Toast from './Toast';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await login({ email, password });
      const { token } = response.data;
      
      localStorage.setItem('token', token);
      setToast({ type: 'success', message: 'Login successful! Redirecting...' });
      
      setTimeout(() => {
        navigate('/');
      }, 1000);
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid credentials. Please try again.');
      setToast({ type: 'error', message: 'Login failed. Please check your credentials.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' }}>
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}
      
      <Container style={{ maxWidth: '420px' }}>
        <Card className="border-0 shadow-lg" style={{ borderRadius: '20px' }}>
          <Card.Body className="p-5">
            <div className="text-center mb-4">
              <div className="bg-primary bg-opacity-10 rounded-circle d-inline-flex p-3 mb-3">
                <i className="fas fa-boxes text-primary" style={{ fontSize: '2.5rem' }}></i>
              </div>
              <h2 className="fw-bold">Welcome Back</h2>
              <p className="text-muted">Sign in to manage your inventory</p>
            </div>

            {error && (
              <Alert variant="danger" className="rounded-3">
                <i className="fas fa-exclamation-circle me-2"></i>
                {error}
              </Alert>
            )}

            <Form onSubmit={handleSubmit} className="form-modern">
              <Form.Group className="mb-3">
                <Form.Label className="fw-semibold">
                  <i className="fas fa-envelope me-1 text-muted"></i> Email Address
                </Form.Label>
                <Form.Control
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="py-2"
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label className="fw-semibold">
                  <i className="fas fa-lock me-1 text-muted"></i> Password
                </Form.Label>
                <Form.Control
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="py-2"
                />
              </Form.Group>

              <Button
                type="submit"
                className="w-100 py-2 mt-2"
                style={{
                  background: 'linear-gradient(135deg, #1a73e8, #0d47a1)',
                  border: 'none',
                  borderRadius: '12px',
                  fontWeight: '600',
                  fontSize: '1rem'
                }}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" />
                    Signing in...
                  </>
                ) : (
                  <>
                    <i className="fas fa-sign-in-alt me-2"></i>
                    Sign In
                  </>
                )}
              </Button>

              <div className="text-center mt-4">
                <p className="text-muted">
                  Don't have an account?{' '}
                  <a href="/register" className="text-primary fw-semibold text-decoration-none">
                    Register here
                  </a>
                </p>
              </div>
            </Form>
          </Card.Body>
        </Card>

        <div className="text-center mt-3 text-white-50">
          <small>&copy; 2026 Inventory Management System</small>
        </div>
      </Container>
    </div>
  );
}

export default Login;