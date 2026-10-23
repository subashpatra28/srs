// src/components/Dashboard/Users/UsersListPage.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, UserRole, UserStatus, UserFilters } from '../../../types/users.types';
import './UsersListPage.css';
import { userServices } from '../../../services/userServices';

export const UsersListPage: React.FC = () => {
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState<UserFilters>({
        role: 'All',
        department: 'All',
        status: 'All',
        search: '',
    });
    const [departments, setDepartments] = useState<string[]>([]);
    const [importing, setImporting] = useState(false);
    const [importResult, setImportResult] = useState<{ created: number; temporaryPasswordsGenerated: number; errors: Array<{ row: number; error: string }> } | null>(null);
    const [importError, setImportError] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            try {
                const [usersData, deptData] = await Promise.all([
                    userServices.list(),           // ✅ was getUsers()
                    userServices.getDepartments(), // ✅ now exists
                ]);
                setUsers(usersData);
                setDepartments(deptData);
            } catch (error) {
                console.error('Error loading users:', error);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, []);

    const filteredUsers = users.filter((user) => {
        if (filters.role && filters.role !== 'All' && user.role !== filters.role) return false;
        if (filters.department && filters.department !== 'All' && user.department !== filters.department)
            return false;
        if (filters.status && filters.status !== 'All' && user.status !== filters.status) return false;
        if (filters.search) {
            const searchLower = filters.search.toLowerCase();
            return (
                user.firstName.toLowerCase().includes(searchLower) ||
                user.lastName.toLowerCase().includes(searchLower) ||
                user.email.toLowerCase().includes(searchLower) ||
                user.employeeId.toLowerCase().includes(searchLower)
            );
        }
        return true;
    });

    const handleStatusToggle = async (userId: string, currentStatus: UserStatus) => {
        const newStatus: UserStatus = currentStatus === 'Active' ? 'Inactive' : 'Active';
        if (window.confirm(`Are you sure you want to ${newStatus.toLowerCase()} this user?`)) {
            try {
                const updatedUser = await userServices.toggleStatus(userId); // ✅ backend flips & returns updated user
                setUsers(users.map((u) => (u.id === userId ? updatedUser : u)));
            } catch (error) {
                console.error('Error toggling status:', error);
            }
        }
    };

    const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const selected = event.target.files?.[0];
        if (!selected) return;
        setImporting(true);
        setImportError('');
        setImportResult(null);
        try {
            const result = await userServices.importCsv(selected);
            setImportResult(result);
            const refreshed = await userServices.list();
            setUsers(refreshed);
        } catch (error) {
            setImportError(error instanceof Error ? error.message : 'User import failed');
        } finally {
            setImporting(false);
            event.target.value = '';
        }
    };

    return (
        <div className="users-list-container">
            <div className="page-header">
                <h2>User Management</h2>
                <div className="user-actions">
                    <label className="btn-secondary import-users-button">
                        {importing ? 'Importing...' : 'Import CSV'}
                        <input type="file" accept=".csv" onChange={handleImport} disabled={importing} />
                    </label>
                    <button className="btn-primary" onClick={() => navigate('/users/add')}>+ Add New User</button>
                </div>
            </div>

            {importError && <div className="import-feedback import-error" role="alert">{importError}</div>}
            {importResult && (
                <div className="import-feedback">
                    Imported {importResult.created} user(s); generated {importResult.temporaryPasswordsGenerated} temporary password(s).
                    {importResult.errors.length > 0 && <span> {importResult.errors.length} row(s) need review.</span>}
                </div>
            )}

            <div className="filters-section">
                <div className="search-bar">
                    <input
                        type="text"
                        placeholder="Search by name, email, or employee ID..."
                        value={filters.search}
                        onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                    />
                </div>

                <div className="filter-group">
                    <select
                        value={filters.role}
                        onChange={(e) => setFilters({ ...filters, role: e.target.value as UserRole | 'All' })}
                    >
                        <option value="All">All Roles</option>
                        <option value="Admin">Admin</option>
                        <option value="Manager">Manager</option>
                        <option value="Employee">Employee</option>
                    </select>

                    <select
                        value={filters.department}
                        onChange={(e) =>
                            setFilters({ ...filters, department: e.target.value as string | 'All' })
                        }
                    >
                        <option value="All">All Departments</option>
                        {departments.map((dept) => (
                            <option key={dept} value={dept}>
                                {dept}
                            </option>
                        ))}
                    </select>

                    <select
                        value={filters.status}
                        onChange={(e) =>
                            setFilters({ ...filters, status: e.target.value as UserStatus | 'All' })
                        }
                    >
                        <option value="All">All Status</option>
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                    </select>
                </div>
            </div>

            {loading ? (
                <div className="loading-state" role="status" aria-live="polite">Loading users...</div>
            ) : (
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Employee ID</th>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Department</th>
                                <th>Role</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredUsers.length > 0 ? (
                                filteredUsers.map((user) => (
                                    <tr key={user.id}>
                                        <td>{user.employeeId}</td>
                                        <td>
                                            <div className="user-name">
                                                {user.firstName} {user.lastName}
                                            </div>
                                        </td>
                                        <td>{user.email}</td>
                                        <td>{user.department}</td>
                                        <td>
                                            <span className={`role-badge role-${user.role.toLowerCase()}`}>
                                                {user.role}
                                            </span>
                                        </td>
                                        <td>
                                            <label className="toggle-switch">
                                                <input
                                                    type="checkbox"
                                                    checked={user.status === 'Active'}
                                                    onChange={() => handleStatusToggle(user.id, user.status)}
                                                />
                                                <span className="toggle-slider"></span>
                                            </label>
                                        </td>
                                        <td>
                                            <div className="action-buttons">
                                                <button
                                                    className="btn-icon btn-view"
                                                    onClick={() => navigate(`/users/${user.id}`)}
                                                    title="View Details"
                                                >
                                                    👁
                                                </button>
                                                <button
                                                    className="btn-icon btn-edit"
                                                    onClick={() => navigate(`/users/edit/${user.id}`)}
                                                    title="Edit"
                                                >
                                                    ✏️
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={7} style={{ textAlign: 'center', padding: '40px' }}>
                                        <span role="status">No users found</span>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};
