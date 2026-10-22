// src/components/Dashboard/Users/EditUserPage.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { UserFormData } from '../../../types/users.types';
import './UserFormPage.css';
import { userServices } from '../../../services/userServices';
import axios from 'axios';

export const EditUserPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [departments, setDepartments] = useState<string[]>([]);
    const [formData, setFormData] = useState<UserFormData>({
        employeeId: '',
        email: '',
        firstName: '',
        lastName: '',
        department: '',
        role: 'Employee',
        phone: '',
            deviceEmpCode: '',
    });

    useEffect(() => {
        const loadData = async () => {
            if (!id) return;
            setLoading(true);
            try {
                const [user, depts] = await Promise.all([
                    userServices.get(id),           // ✅ was getUserById(id)
                    userServices.getDepartments(),
                ]);
                if (user) {
                    setFormData({
                        employeeId: user.employeeId,
                        email: user.email,
                        firstName: user.firstName,
                        lastName: user.lastName,
                        department: user.department || '',   // ✅ guard optional field
                        role: user.role,
                        phone: user.phone || '',
                        deviceEmpCode: user.deviceEmpCode || '',
                    });
                }
                setDepartments(depts);
            } catch (error) {
                console.error('Error loading user:', error);
                setError('Failed to load user data');
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [id]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!id) return;

        if (
            !formData.employeeId ||
            !formData.email ||
            !formData.firstName ||
            !formData.lastName ||
            !formData.department
        ) {
            setError('Please fill in all required fields');
            return;
        }

        setSubmitting(true);
        try {
            await userServices.update(id, formData);   // ✅ was updateUser(id, formData)
            navigate('/users');
        } catch (err) {
            console.error('Error updating user:', err);
            if (axios.isAxiosError(err) && err.response?.data?.detail) {
                setError(err.response.data.detail);
            } else {
                setError('Failed to update user');
            }
        } finally {
            setSubmitting(false);
        }
    };

    const handleResetPassword = async () => {
        if (!id) return;
        if (window.confirm('Are you sure you want to reset this user password?')) {
            try {
                const res = await userServices.resetPassword(id);   // ✅ now exists
                alert(`Password reset successfully. Temporary password: ${res.temporaryPassword}`);
            } catch (error) {
                console.error('Error resetting password:', error);
                alert('Failed to reset password');
            }
        }
    };

    const handleDelete = async () => {
        if (!id) return;
        if (window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
            try {
                await userServices.remove(id);   // ✅ was deleteUser(id)
                navigate('/users');
            } catch (error) {
                console.error('Error deleting user:', error);
                if (axios.isAxiosError(error) && error.response?.data?.detail) {
                    alert(error.response.data.detail);  // ✅ surfaces "cannot be deleted" guard from backend
                } else {
                    alert('Failed to delete user');
                }
            }
        }
    };

    if (loading) {
        return <div className="loading-state">Loading user data...</div>;
    }

    return (
        <div className="user-form-container">
            <div className="form-header">
                <button className="back-btn" onClick={() => navigate('/users')}>
                    ← Back to Users
                </button>
                <h2>Edit User</h2>
            </div>

            {error && <div className="error-message">{error}</div>}

            <form onSubmit={handleSubmit} className="user-form">
                <div className="form-grid">
                    <div className="form-group">
                        <label>Employee ID *</label>
                        <input
                            type="text"
                            name="employeeId"
                            value={formData.employeeId}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Email *</label>
                        <input
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>First Name *</label>
                        <input
                            type="text"
                            name="firstName"
                            value={formData.firstName}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Last Name *</label>
                        <input
                            type="text"
                            name="lastName"
                            value={formData.lastName}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Department *</label>
                        <select name="department" value={formData.department} onChange={handleChange} required>
                            <option value="">Select Department</option>
                            {departments.map((dept) => (
                                <option key={dept} value={dept}>
                                    {dept}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-group">
                        <label>Role *</label>
                        <select name="role" value={formData.role} onChange={handleChange} required>
                            <option value="Employee">Employee</option>
                            <option value="Manager">Manager</option>
                            <option value="Admin">Admin</option>
                        </select>
                    </div>

                    <div className="form-group">
                        <label>Phone</label>
                        <input type="tel" name="phone" value={formData.phone} onChange={handleChange} />
                    </div>

                    <div className="form-group">
                        <label>Attendance Device Code</label>
                        <input type="text" name="deviceEmpCode" value={formData.deviceEmpCode || ''} onChange={handleChange} placeholder="e.g., 301" />
                    </div>
                </div>

                <div className="form-actions">
                    <button type="button" className="btn-danger-outline" onClick={handleDelete}>
                        Delete User
                    </button>
                    <button type="button" className="btn-secondary" onClick={handleResetPassword}>
                        Reset Password
                    </button>
                    <button type="submit" className="btn-primary" disabled={submitting}>
                        {submitting ? 'Updating...' : 'Update User'}
                    </button>
                </div>
            </form>
        </div>
    );
};
