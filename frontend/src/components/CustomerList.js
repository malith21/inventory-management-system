import React, { useState, useEffect, useCallback } from 'react';
import { Table, Button, InputGroup, Form, Modal } from 'react-bootstrap';
import { getCustomers, createCustomer, updateCustomer, deleteCustomer, syncData, isOnline, getOfflineQueueStatus } from '../api';
import Toast from './Toast';

function CustomerList() {
    const [customers, setCustomers] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [editingCustomer, setEditingCustomer] = useState(null);
    const [toast, setToast] = useState(null);
    const [isOffline, setIsOffline] = useState(false);
    const [pendingSync, setPendingSync] = useState(0);
    const [formData, setFormData] = useState({
        full_name: '',
        email: '',
        phone_number: '',
        address: ''
    });

    const loadCustomers = useCallback(async () => {
        setLoading(true);
        try {
            const response = await getCustomers(searchTerm);
            const data = response.data.data || [];
            setCustomers(data);
            
            const online = await isOnline();
            setIsOffline(!online);
            
            if (online) {
                const status = await getOfflineQueueStatus();
                setPendingSync(status.queueLength || 0);
            }
        } catch (error) {
            console.error('Error loading customers:', error);
            showToast('error', 'Failed to load customers');
        } finally {
            setLoading(false);
        }
    }, [searchTerm]);

    useEffect(() => {
        loadCustomers();

        const handleOnline = () => {
            setIsOffline(false);
            showToast('success', '🔄 Online! Syncing data...');
            syncData().then(result => {
                showToast('success', `✅ ${result.message}`);
                loadCustomers();
                getOfflineQueueStatus().then(status => {
                    setPendingSync(status.queueLength || 0);
                });
            });
        };

        const handleOffline = () => {
            setIsOffline(true);
            showToast('warning', '📶 Offline - Data will be saved locally');
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        // ✅ Listen for Electron sync:complete event
        // When main.js syncs SQLite → RabbitMQ → PostgreSQL and marks records synced,
        // it fires this event so the UI auto-refreshes within 30 seconds.
        if (window.electronAPI?.onSyncComplete) {
            window.electronAPI.onSyncComplete((result) => {
                if (result.synced > 0) {
                    console.log(`🔄 Sync complete received: ${result.synced} items synced`);
                    showToast('success', `✅ ${result.synced} item(s) synced to server!`);
                    loadCustomers(); // Reload to update "Pending Sync" → "Synced" badges
                }
            });
        }

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
            // Clean up Electron listener
            if (window.electronAPI?.removeSyncCompleteListener) {
                window.electronAPI.removeSyncCompleteListener();
            }
        };
    }, [loadCustomers]);

    const showToast = (type, message) => {
        setToast({ type, message });
        setTimeout(() => setToast(null), 4000);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            let response;
            if (editingCustomer) {
                response = await updateCustomer(editingCustomer.id, formData);
                showToast('success', '✅ Customer updated successfully!');
            } else {
                response = await createCustomer(formData);
                showToast('success', '✅ Customer created successfully!');
            }
            
            const newCustomer = response.data.data;
            if (editingCustomer) {
                setCustomers(prev => prev.map(c => c.id === newCustomer.id ? newCustomer : c));
            } else {
                setCustomers(prev => [newCustomer, ...prev]);
            }
            
            setShowModal(false);
            resetForm();
            
            const online = await isOnline();
            if (online) {
                await loadCustomers();
            } else {
                const status = await getOfflineQueueStatus();
                setPendingSync(status.queueLength || 0);
            }
        } catch (error) {
            console.error('Error saving customer:', error);
            showToast('error', error.response?.data?.error || 'Failed to save customer');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this customer?')) return;
        
        setLoading(true);
        try {
            await deleteCustomer(id);
            setCustomers(prev => prev.filter(c => c.id !== id));
            showToast('success', '✅ Customer deleted successfully!');
            
            const online = await isOnline();
            if (online) {
                await loadCustomers();
            }
        } catch (error) {
            console.error('Error deleting customer:', error);
            showToast('error', 'Failed to delete customer');
        } finally {
            setLoading(false);
        }
    };

    const handleSync = async () => {
        const online = await isOnline();
        if (!online) {
            showToast('warning', '📶 Offline - Cannot sync');
            return;
        }
        
        showToast('info', '🔄 Syncing...');
        const result = await syncData();
        showToast('success', `✅ ${result.message}`);
        await loadCustomers();
        const status = await getOfflineQueueStatus();
        setPendingSync(status.queueLength || 0);
    };

    const resetForm = () => {
        setFormData({
            full_name: '',
            email: '',
            phone_number: '',
            address: ''
        });
        setEditingCustomer(null);
    };

    const openModal = (customer = null) => {
        if (customer) {
            setEditingCustomer(customer);
            setFormData({
                full_name: customer.full_name || '',
                email: customer.email || '',
                phone_number: customer.phone_number || '',
                address: customer.address || ''
            });
        } else {
            resetForm();
        }
        setShowModal(true);
    };

    return (
        <div>
            {toast && <Toast {...toast} onClose={() => setToast(null)} />}

            {isOffline && (
                <div className="alert alert-warning text-center">
                    <i className="fas fa-wifi me-2"></i>
                    You are offline. Data will be saved locally and synced when online.
                </div>
            )}

            {!isOffline && pendingSync > 0 && (
                <div className="alert alert-info text-center d-flex justify-content-between align-items-center">
                    <span>
                        <i className="fas fa-sync-alt fa-spin me-2"></i>
                        {pendingSync} items pending sync
                    </span>
                    <Button variant="outline-primary" size="sm" onClick={handleSync}>
                        Sync Now
                    </Button>
                </div>
            )}

            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2 className="fw-bold">
                    <i className="fas fa-users text-primary me-2"></i>
                    Customer Management
                </h2>
                <div>
                    <Button
                        variant="outline-secondary"
                        className="me-2"
                        onClick={loadCustomers}
                        disabled={loading}
                    >
                        <i className="fas fa-sync-alt me-1"></i>
                        Refresh
                    </Button>
                    <Button
                        className="btn-modern btn-modern-primary"
                        onClick={() => openModal()}
                    >
                        <i className="fas fa-plus me-2"></i>
                        Add Customer
                    </Button>
                </div>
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
                            <Button variant="outline-secondary" onClick={() => setSearchTerm('')}>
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
                                <th>Status</th>
                                <th className="text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="7" className="text-center py-4">
                                        <div className="spinner-modern mx-auto"></div>
                                        <div className="mt-2 text-muted">Loading...</div>
                                    </td>
                                </tr>
                            ) : customers.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="text-center py-4 text-muted">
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
                                        <td>
                                            {customer.synced === 0 ? (
                                                <span className="badge bg-warning text-dark">
                                                    <i className="fas fa-clock me-1"></i>
                                                    Pending Sync
                                                </span>
                                            ) : (
                                                <span className="badge bg-success">
                                                    <i className="fas fa-check-circle me-1"></i>
                                                    Synced
                                                </span>
                                            )}
                                        </td>
                                        <td className="text-center">
                                            <Button
                                                variant="warning"
                                                size="sm"
                                                className="me-2"
                                                onClick={() => openModal(customer)}
                                            >
                                                <i className="fas fa-edit"></i>
                                            </Button>
                                            <Button
                                                variant="danger"
                                                size="sm"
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

            <Modal show={showModal} onHide={() => setShowModal(false)} centered>
                <Modal.Header closeButton className="border-0">
                    <Modal.Title className="fw-bold">
                        <i className="fas fa-user me-2 text-primary"></i>
                        {editingCustomer ? 'Edit Customer' : 'Add New Customer'}
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form onSubmit={handleSubmit} className="form-modern">
                        <Form.Group className="mb-3">
                            <Form.Label className="fw-semibold">Full Name *</Form.Label>
                            <Form.Control
                                type="text"
                                name="full_name"
                                placeholder="Enter full name"
                                value={formData.full_name}
                                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                                required
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label className="fw-semibold">Email *</Form.Label>
                            <Form.Control
                                type="email"
                                name="email"
                                placeholder="Enter email address"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                required
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label className="fw-semibold">Phone Number *</Form.Label>
                            <Form.Control
                                type="tel"
                                name="phone_number"
                                placeholder="0712345678"
                                value={formData.phone_number}
                                onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                                required
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label className="fw-semibold">Address</Form.Label>
                            <Form.Control
                                as="textarea"
                                name="address"
                                rows={3}
                                placeholder="Enter address"
                                value={formData.address}
                                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                            />
                        </Form.Group>

                        <div className="d-flex gap-2 mt-4">
                            <Button
                                type="submit"
                                variant="primary"
                                className="flex-grow-1"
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
                                        {editingCustomer ? 'Update Customer' : 'Create Customer'}
                                    </>
                                )}
                            </Button>
                            <Button
                                variant="secondary"
                                onClick={() => setShowModal(false)}
                                disabled={loading}
                            >
                                Cancel
                            </Button>
                        </div>
                    </Form>
                </Modal.Body>
            </Modal>
        </div>
    );
}

export default CustomerList;