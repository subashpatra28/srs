// src/components/Dashboard/Leaves/LeaveApprovalsPage.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { leaveService } from '../../../services/leaveService';
import { LeaveRequest, LeaveStatus } from '../../../types/leaves.types';
import { StatusBadge } from './components/StatusBadge';
import './LeaveApprovalsPage.css';

export const LeaveApprovalsPage: React.FC = () => {
    const [requests, setRequests] = useState<LeaveRequest[]>([]);
    const [filteredRequests, setFilteredRequests] = useState<LeaveRequest[]>([]);
    const [activeTab, setActiveTab] = useState<LeaveStatus | 'All'>('Pending');
    const [rejectReason, setRejectReason] = useState('');
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [actionInProgress, setActionInProgress] = useState(false);
    const navigate = useNavigate();

    // ✅ Load requests based on active tab
    useEffect(() => {
        const loadRequests = async () => {
            setLoading(true);
            setError(null);

            try {
                let data: LeaveRequest[];

                if (activeTab === 'Pending') {
                    data = await leaveService.getPending();
                } else if (activeTab === 'All') {
                    // Load all by fetching history and pending
                    const [pending, history] = await Promise.all([
                        leaveService.getPending(),
                        leaveService.getHistory(),
                    ]);
                    data = [...pending, ...history];
                } else {
                    // Load approved/rejected from history
                    const history = await leaveService.getHistory();
                    data = history.filter((req) => req.status === activeTab);
                }

                setRequests(data);
                setFilteredRequests(data);
            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : 'Failed to load requests';
                console.error('Error loading requests:', err);
                setError(errorMessage);
                setRequests([]);
                setFilteredRequests([]);
            } finally {
                setLoading(false);
            }
        };

        loadRequests();
    }, [activeTab]);

    const handleApprove = async (id: string) => {
        if (!window.confirm('Are you sure you want to approve this leave request?')) {
            return;
        }

        setActionInProgress(true);
        setError(null);

        try {
            await leaveService.updateStatus(id, 'Approved');
            setRequests(requests.filter((req) => req.id !== id));
            setFilteredRequests(filteredRequests.filter((req) => req.id !== id));
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to approve request';
            console.error('Error approving:', err);
            setError(errorMessage);
        } finally {
            setActionInProgress(false);
        }
    };

    const handleRejectClick = (id: string) => {
        setSelectedId(id);
        setRejectReason('');
        setShowRejectModal(true);
    };

    const handleReject = async () => {
        if (!selectedId) return;

        if (!rejectReason.trim()) {
            setError('Please provide a reason for rejection');
            return;
        }

        setActionInProgress(true);
        setError(null);

        try {
            await leaveService.updateStatus(selectedId, 'Rejected', rejectReason);
            setShowRejectModal(false);
            setRejectReason('');
            setSelectedId(null);
            setRequests(requests.filter((req) => req.id !== selectedId));
            setFilteredRequests(filteredRequests.filter((req) => req.id !== selectedId));
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to reject request';
            console.error('Error rejecting:', err);
            setError(errorMessage);
        } finally {
            setActionInProgress(false);
        }
    };

    const closeRejectModal = () => {
        setShowRejectModal(false);
        setRejectReason('');
        setSelectedId(null);
    };

    const pendingCount = requests.filter((req) => req.status === 'Pending').length;

    return (
        <div className="approvals-page">
            <div className="page-header">
                <div>
                    <h2>Leave Approvals</h2>
                    <p className="page-subtitle">Review and manage leave requests</p>
                </div>
                <div className="badge-counter pending-count">
                    <span className="badge-number">{pendingCount}</span>
                    <span className="badge-label">Pending</span>
                </div>
            </div>

            {error && (
                <div className="error-alert">
                    <p>{error}</p>
                    <button onClick={() => setError(null)}>✕</button>
                </div>
            )}

            <div className="tabs">
                {(['Pending', 'Approved', 'Rejected'] as const).map((tab) => (
                    <button
                        key={tab}
                        className={`tab-button ${activeTab === tab ? 'active' : ''}`}
                        onClick={() => setActiveTab(tab)}
                        title={`View ${tab.toLowerCase()} leave requests`}
                    >
                        {tab}
                        {tab === 'Pending' && ` (${pendingCount})`}
                    </button>
                ))}
            </div>

            {loading ? (
                <div className="loading-state">
                    <p>Loading leave requests...</p>
                </div>
            ) : filteredRequests.length > 0 ? (
                <div className="table-container">
                    <table className="approval-table">
                        <thead>
                            <tr>
                                <th>Employee</th>
                                <th>Type</th>
                                <th>Dates</th>
                                <th>Days</th>
                                <th>Reason</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredRequests.map((req) => (
                                <tr key={req.id}>
                                    <td>
                                        <div className="emp-info">
                                            <strong>{req.employeeName}</strong>
                                            <small>{req.employeeId}</small>
                                        </div>
                                    </td>
                                    <td>
                                        <span className={`type-badge type-${req.type.toLowerCase()}`}>
                                            {req.type}
                                        </span>
                                    </td>
                                    <td className="dates-cell">
                                        <small>
                                            {new Date(req.startDate).toLocaleDateString()} to{' '}
                                            {new Date(req.endDate).toLocaleDateString()}
                                        </small>
                                    </td>
                                    <td className="days-cell">{req.days}</td>
                                    <td className="reason-cell" title={req.reason}>
                                        {req.reason.length > 40
                                            ? `${req.reason.substring(0, 40)}...`
                                            : req.reason}
                                    </td>
                                    <td>
                                        <StatusBadge status={req.status} />
                                    </td>
                                    <td>
                                        <div className="action-buttons">
                                            {activeTab === 'Pending' ? (
                                                <>
                                                    <button
                                                        className="btn-approve"
                                                        onClick={() => handleApprove(req.id)}
                                                        disabled={actionInProgress}
                                                        title="Approve this request"
                                                    >
                                                        ✓ Approve
                                                    </button>
                                                    <button
                                                        className="btn-reject"
                                                        onClick={() => handleRejectClick(req.id)}
                                                        disabled={actionInProgress}
                                                        title="Reject this request"
                                                    >
                                                        ✕ Reject
                                                    </button>
                                                </>
                                            ) : (
                                                <button
                                                    className="btn-view"
                                                    onClick={() => navigate(`/leaves/${req.id}`)}
                                                    title="View request details"
                                                >
                                                    👁️ View
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="empty-state">
                    <p>No {activeTab === 'All' ? '' : activeTab.toLowerCase()} leave requests found</p>
                </div>
            )}

            {showRejectModal && (
                <div className="modal-overlay" onClick={closeRejectModal}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Reject Leave Request</h3>
                            <button className="modal-close" onClick={closeRejectModal}>
                                ✕
                            </button>
                        </div>

                        {error && (
                            <div className="error-alert modal-error">
                                <p>{error}</p>
                            </div>
                        )}

                        <div className="modal-body">
                            <label htmlFor="reject-reason">
                                Reason for Rejection <span className="required">*</span>
                            </label>
                            <textarea
                                id="reject-reason"
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                                placeholder="Please provide a clear reason for rejecting this request..."
                                rows={4}
                                disabled={actionInProgress}
                                autoFocus
                            />
                        </div>

                        <div className="modal-footer">
                            <button
                                className="btn-secondary"
                                onClick={closeRejectModal}
                                disabled={actionInProgress}
                            >
                                Cancel
                            </button>
                            <button
                                className="btn-danger"
                                onClick={handleReject}
                                disabled={actionInProgress || !rejectReason.trim()}
                            >
                                {actionInProgress ? 'Rejecting...' : 'Confirm Reject'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default LeaveApprovalsPage;