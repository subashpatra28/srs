// src/components/Dashboard/Leaves/LeaveApprovalsPage.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { leaveService } from '../../../services/leaveService';
import { LeaveRequest, LeaveStatus } from '../../../types/leaves.types';
import { StatusBadge } from './components/StatusBadge';
import './LeaveApprovalsPage.css';

export const LeaveApprovalsPage: React.FC = () => {
    const [requests, setRequests] = useState<LeaveRequest[]>([]);
    const [activeTab, setActiveTab] = useState<LeaveStatus | 'All'>('Pending');
    const [rejectReason, setRejectReason] = useState('');
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    // ✅ FIX: Define async function inside useEffect
    useEffect(() => {
        const loadRequests = async () => {
            setLoading(true);
            try {
                const data = await leaveService.getPendingApprovals();
                setRequests(data);
            } catch (error) {
                console.error('Error loading requests:', error);
            } finally {
                setLoading(false);
            }
        };

        loadRequests();
    }, [activeTab]);

    const handleApprove = async (id: string) => {
        if (window.confirm('Approve this request?')) {
            try {
                await leaveService.updateStatus(id, 'Approved');
                // Reload data
                setLoading(true);
                const data = await leaveService.getPendingApprovals();
                setRequests(data);
                setLoading(false);
            } catch (error) {
                console.error('Error approving:', error);
                alert('Failed to approve request');
                setLoading(false);
            }
        }
    };

    const handleRejectClick = (id: string) => {
        setSelectedId(id);
        setShowRejectModal(true);
    };

    const handleReject = async () => {
        if (selectedId) {
            try {
                await leaveService.updateStatus(selectedId, 'Rejected', rejectReason);
                setShowRejectModal(false);
                setRejectReason('');
                setSelectedId(null);
                // Reload data
                setLoading(true);
                const data = await leaveService.getPendingApprovals();
                setRequests(data);
                setLoading(false);
            } catch (error) {
                console.error('Error rejecting:', error);
                alert('Failed to reject request');
                setLoading(false);
            }
        }
    };

    return (
        <div className="approvals-page">
            <div className="page-header">
                <h2>Leave Approvals</h2>
                <div className="badge-counter">Pending: {requests.length}</div>
            </div>

            <div className="tabs">
                {['Pending', 'Approved', 'Rejected'].map((tab) => (
                    <button
                        key={tab}
                        className={activeTab === tab ? 'active' : ''}
                        onClick={() => setActiveTab(tab as LeaveStatus)}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {loading ? (
                <div className="loading-state">Loading...</div>
            ) : (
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
                        {requests.length > 0 ? (
                            requests.map((req) => (
                                <tr key={req.id}>
                                    <td>
                                        <div className="emp-info">
                                            <strong>{req.employeeName}</strong>
                                            <small>{req.employeeId}</small>
                                        </div>
                                    </td>
                                    <td>{req.type}</td>
                                    <td>{req.startDate} - {req.endDate}</td>
                                    <td>{req.days}</td>
                                    <td title={req.reason}>{req.reason.substring(0, 30)}...</td>
                                    <td><StatusBadge status={req.status} /></td>
                                    <td>
                                        {activeTab === 'Pending' ? (
                                            <>
                                                <button
                                                    className="btn-approve"
                                                    onClick={() => handleApprove(req.id)}
                                                >
                                                    Approve
                                                </button>
                                                <button
                                                    className="btn-reject"
                                                    onClick={() => handleRejectClick(req.id)}
                                                >
                                                    Reject
                                                </button>
                                            </>
                                        ) : (
                                            <button
                                                className="btn-view"
                                                onClick={() => navigate(`/leaves/${req.id}`)}
                                            >
                                                View
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={7} style={{ textAlign: 'center', padding: '40px' }}>
                                    No requests found
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            )}

            {showRejectModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h3>Reject Request</h3>
                        <textarea
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                            placeholder="Reason for rejection"
                            rows={4}
                            style={{ width: '100%', marginTop: '15px', marginBottom: '15px' }}
                        />
                        <div className="modal-footer">
                            <button
                                className="btn-secondary"
                                onClick={() => {
                                    setShowRejectModal(false);
                                    setRejectReason('');
                                    setSelectedId(null);
                                }}
                            >
                                Cancel
                            </button>
                            <button className="btn-danger" onClick={handleReject}>
                                Confirm Reject
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};