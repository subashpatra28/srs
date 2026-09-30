// src/components/Dashboard/Users/UserDetailsPage.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { User, UserSummary } from '../../../types/users.types';
import './UserDetailsPage.css';
import { userService } from '../../../services/userServices';

export const UserDetailsPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<User | null>(null);
    const [summary, setSummary] = useState<UserSummary | null>(null);

    useEffect(() => {
        const loadData = async () => {
            if (!id) return;
            setLoading(true);
            try {
                const [userData, summaryData] = await Promise.all([
                    userService.getUserById(id),
                    userService.getUserSummary(id),
                ]);
                setUser(userData ?? null);
                setSummary(summaryData);
            } catch (error) {
                console.error('Error loading user details:', error);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [id]);

    const handleInitializeLeave = async () => {
        if (!id) return;
        if (window.confirm('Initialize leave balance for this user?')) {
            try {
                await userService.initializeLeaveBalance(id);
                alert('Leave balance initialized successfully');
            } catch (error) {
                console.error('Error initializing leave:', error);
                alert('Failed to initialize leave balance');
            }
        }
    };

    if (loading) {
        return <div className="loading-state">Loading user details...</div>;
    }

    if (!user) {
        return (
            <div className="error-state">
                <h2>User Not Found</h2>
                <button className="btn-primary" onClick={() => navigate('/users')}>
                    Back to Users
                </button>
            </div>
        );
    }

    return (
        <div className="user-details-container">
            <div className="page-header">
                <button className="back-btn" onClick={() => navigate('/users')}>
                    ← Back to Users
                </button>
                <div className="header-actions">
                    <button className="btn-secondary" onClick={() => navigate(`/users/edit/${id}`)}>
                        Edit User
                    </button>
                    <button className="btn-primary" onClick={handleInitializeLeave}>
                        Initialize Leave Balance
                    </button>
                </div>
            </div>

            <div className="details-grid">
                {/* Profile Information */}
                <div className="card profile-card">
                    <div className="card-header">
                        <h3>Profile Information</h3>
                    </div>
                    <div className="card-body">
                        <div className="profile-avatar">
                            {user.firstName.charAt(0)}
                            {user.lastName.charAt(0)}
                        </div>
                        <h2>
                            {user.firstName} {user.lastName}
                        </h2>
                        <span className={`role-badge role-${user.role.toLowerCase()}`}>{user.role}</span>
                        <span className={`status-badge status-${user.status.toLowerCase()}`}>
                            {user.status}
                        </span>

                        <div className="info-grid">
                            <div className="info-item">
                                <label>Employee ID</label>
                                <span>{user.employeeId}</span>
                            </div>
                            <div className="info-item">
                                <label>Email</label>
                                <span>{user.email}</span>
                            </div>
                            <div className="info-item">
                                <label>Phone</label>
                                <span>{user.phone || 'N/A'}</span>
                            </div>
                            <div className="info-item">
                                <label>Department</label>
                                <span>{user.department}</span>
                            </div>
                            <div className="info-item">
                                <label>Created At</label>
                                <span>{user.createdAt}</span>
                            </div>
                            <div className="info-item">
                                <label>Last Login</label>
                                <span>{user.lastLogin || 'Never'}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Leave Summary */}
                {summary && (
                    <div className="card summary-card">
                        <div className="card-header">
                            <h3>Leave Summary</h3>
                        </div>
                        <div className="card-body">
                            <div className="summary-grid">
                                <div className="summary-item">
                                    <div className="summary-value">{summary.totalLeaves}</div>
                                    <div className="summary-label">Total Leaves</div>
                                </div>
                                <div className="summary-item">
                                    <div className="summary-value">{summary.usedLeaves}</div>
                                    <div className="summary-label">Used Leaves</div>
                                </div>
                                <div className="summary-item">
                                    <div className="summary-value">{summary.pendingLeaves}</div>
                                    <div className="summary-label">Pending</div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Attendance Summary */}
                {summary && (
                    <div className="card summary-card">
                        <div className="card-header">
                            <h3>Attendance Summary</h3>
                        </div>
                        <div className="card-body">
                            <div className="summary-grid">
                                <div className="summary-item">
                                    <div className="summary-value">{summary.totalAttendance}</div>
                                    <div className="summary-label">Total Days</div>
                                </div>
                                <div className="summary-item">
                                    <div className="summary-value">{summary.presentDays}</div>
                                    <div className="summary-label">Present</div>
                                </div>
                                <div className="summary-item">
                                    <div className="summary-value">{summary.absentDays}</div>
                                    <div className="summary-label">Absent</div>
                                </div>
                                <div className="summary-item">
                                    <div className="summary-value">{summary.lateDays}</div>
                                    <div className="summary-label">Late</div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};