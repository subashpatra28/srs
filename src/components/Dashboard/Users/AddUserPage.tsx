// src/components/Dashboard/Users/AddUserPage.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserFormData } from '../../../types/users.types';
import './UserFormPage.css';
import { userServices } from '../../../services/userServices';
import axios from 'axios';

export const AddUserPage: React.FC = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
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
        password: '',
        deviceEmpCode: '',
    });

    useEffect(() => {
        const loadDepartments = async () => {
            try {
                const depts = await userServices.getDepartments();
                setDepartments(depts);
            } catch (error) {
                console.error('Error loading departments:', error);
            }
        };

        loadDepartments();
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        // Validation
        if (
            !formData.employeeId ||
            !formData.email ||
            !formData.firstName ||
            !formData.lastName ||
            !formData.department ||
            !formData.password
        ) {
            setError('Please fill in all required fields');
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email)) {
            setError('Please enter a valid email address');
            return;
        }

        setLoading(true);
        try {
            await userServices.create(formData);   // ✅ was addUser(formData)
            navigate('/users');
        } catch (err) {
            console.error('Error adding user:', err);
            // ✅ surface backend's actual error message (e.g. "Email already exists")
            if (axios.isAxiosError(err) && err.response?.data?.detail) {
                setError(err.response.data.detail);
            } else {
                setError('Failed to add user');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="user-form-container">
            <div className="form-header">
                <button className="back-btn" onClick={() => navigate('/users')}>
                    ← Back to Users
                </button>
                <h2>Add New User</h2>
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
                            placeholder="e.g., EMP001"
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
                            placeholder="email@company.com"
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
                        <input
                            type="tel"
                            name="phone"
                            value={formData.phone}
                            onChange={handleChange}
                            placeholder="+1 234 567 8901"
                        />
                    </div>

                    <div className="form-group">
                        <label>Attendance Device Code</label>
                        <input type="text" name="deviceEmpCode" value={formData.deviceEmpCode || ''} onChange={handleChange} placeholder="e.g., 301" />
                    </div>

                    <div className="form-group">
                        <label>Initial Password *</label>
                        <input
                            type="password"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            required
                            minLength={6}
                        />
                    </div>
                </div>

                <div className="form-actions">
                    <button type="button" className="btn-secondary" onClick={() => navigate('/users')}>
                        Cancel
                    </button>
                    <button type="submit" className="btn-primary" disabled={loading}>
                        {loading ? 'Adding User...' : 'Add User'}
                    </button>
                </div>
            </form>
        </div>
    );
};
