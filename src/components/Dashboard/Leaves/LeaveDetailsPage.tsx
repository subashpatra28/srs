// src/components/Dashboard/Leaves/LeaveDetailsPage.tsx
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { leaveService } from '../../../services/leaveService';
import { LeaveRequest } from '../../../types/leaves.types';
import { StatusBadge } from './components/StatusBadge';
import { useAuth } from '../../../context/useAuth';   // ✅ NEW
import './LeaveDetailsPage.css';

const getFullErrorMessage = (error: unknown): { message: string; details?: string } => {
    if (error instanceof Error) {
        let details = '';
        if ('cause' in error && error.cause) {
            const cause = error.cause as Error;
            details = cause.message;
        }
        return { message: error.message, details: details || undefined };
    }
    return { message: String(error) };
};

export const LeaveDetailsPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();   // ✅ NEW — current logged-in user

    const [leave, setLeave] = useState<LeaveRequest | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<{ message: string; details?: string } | null>(null);
    const [cancelling, setCancelling] = useState(false);
    const [processing, setProcessing] = useState(false);          // ✅ NEW — approve/reject in progress
    const [showRejectModal, setShowRejectModal] = useState(false); // ✅ NEW
    const [rejectReason, setRejectReason] = useState('');          // ✅ NEW

    useEffect(() => {
        const fetchLeave = async () => {
            if (!id || id.trim() === '') {
                setError({ message: 'Invalid leave ID', details: 'No leave ID was provided in the URL' });
                setLoading(false);
                return;
            }

            setLoading(true);
            setError(null);

            try {
                const data = await leaveService.getDetails(id);
                setLeave(data ?? null);
            } catch (err) {
                const errorInfo = getFullErrorMessage(err);
                console.error('Error fetching leave details:', err);
                setError(errorInfo);
                setLeave(null);
            } finally {
                setLoading(false);
            }
        };

        fetchLeave();
    }, [id]);

    const handleCancel = async () => {
        if (!id) return;
        if (!window.confirm('Are you sure you want to cancel this application?')) return;

        setCancelling(true);
        setError(null);

        try {
            await leaveService.cancel(id);
            setTimeout(() => {
                navigate('/leaves', { state: { message: 'Leave application cancelled successfully' } });
            }, 500);
        } catch (err) {
            const errorInfo = getFullErrorMessage(err);
            console.error('Error cancelling leave:', err);
            setError(errorInfo);
        } finally {
            setCancelling(false);
        }
    };

    // ✅ NEW — Approve handler
    const handleApprove = async () => {
        if (!id) return;
        if (!window.confirm('Approve this leave request?')) return;

        setProcessing(true);
        setError(null);

        try {
            const updated = await leaveService.updateStatus(id, 'Approved');
            setLeave(updated);
        } catch (err) {
            const errorInfo = getFullErrorMessage(err);
            console.error('Error approving leave:', err);
            setError(errorInfo);
        } finally {
            setProcessing(false);
        }
    };

    // ✅ NEW — Reject handler (opens modal for reason)
    const handleRejectClick = () => {
        setRejectReason('');
        setShowRejectModal(true);
    };

    const handleRejectConfirm = async () => {
        if (!id) return;
        if (!rejectReason.trim()) {
            setError({ message: 'Please provide a reason for rejection' });
            return;
        }

        setProcessing(true);
        setError(null);

        try {
            const updated = await leaveService.updateStatus(id, 'Rejected', rejectReason);
            setLeave(updated);
            setShowRejectModal(false);
            setRejectReason('');
        } catch (err) {
            const errorInfo = getFullErrorMessage(err);
            console.error('Error rejecting leave:', err);
            setError(errorInfo);
        } finally {
            setProcessing(false);
        }
    };

    if (loading) {
        return (
            <div className="details-container">
                <div className="loading-state">Loading leave details...</div>
            </div>
        );
    }

    if (error || !leave) {
        return (
            <div className="details-container">
                <div className="error-state">
                    <h2>⚠️ Unable to Load Leave Details</h2>
                    {error && (
                        <>
                            <p className="error-message">{error.message}</p>
                            {error.details && (
                                <details className="error-details">
                                    <summary>Technical Details</summary>
                                    <p className="error-cause">{error.details}</p>
                                </details>
                            )}
                        </>
                    )}
                    <p className="error-hint">
                        {error?.message.includes('not found')
                            ? 'The leave request you are looking for does not exist.'
                            : error?.message.includes('permission')
                                ? 'You do not have permission to view this leave request.'
                                : error?.message.includes('Authentication')
                                    ? 'Your session has expired. Please log in again.'
                                    : 'There was a problem loading the leave request details.'}
                    </p>
                    <button className="btn-primary" onClick={() => navigate('/leaves')}>
                        Back to My Leaves
                    </button>
                </div>
            </div>
        );
    }

    // ✅ NEW — role-based visibility logic
    const isOwner = user?.employeeId === leave.employeeId;
    const isManagerOrAdmin = user?.role === 'Manager' || user?.role === 'Admin';
    const isPending = leave.status === 'Pending';

    return (
        <div className="details-container">
            <button className="back-btn" onClick={() => navigate('/leaves')}>
                ← Back to My Leaves
            </button>

            <div className="details-card">
                <div className="details-header">
                    <div>
                        <h2>{leave.type} Leave Request</h2>
                        <p className="details-subtitle">
                            Applied on {new Date(leave.appliedDate).toLocaleDateString()}
                        </p>
                    </div>
                    <StatusBadge status={leave.status} />
                </div>

                <div className="details-grid">
                    <div className="detail-item">
                        <label>Employee</label>
                        <span className="detail-value">{leave.employeeName}</span>
                    </div>
                    <div className="detail-item">
                        <label>Employee ID</label>
                        <span className="detail-value">{leave.employeeId}</span>
                    </div>
                    <div className="detail-item">
                        <label>Leave Type</label>
                        <span className={`leave-type-badge type-${leave.type.toLowerCase()}`}>
                            {leave.type}
                        </span>
                    </div>
                    <div className="detail-item">
                        <label>Duration</label>
                        <span className="detail-value">
                            {new Date(leave.startDate).toLocaleDateString()} to{' '}
                            {new Date(leave.endDate).toLocaleDateString()}
                        </span>
                    </div>
                    <div className="detail-item">
                        <label>Total Days</label>
                        <span className="detail-value detail-highlight">{leave.days} days</span>
                    </div>
                    <div className="detail-item">
                        <label>Applied On</label>
                        <span className="detail-value">
                            {new Date(leave.appliedDate).toLocaleDateString()}
                        </span>
                    </div>

                    <div className="detail-item full-width">
                        <label>Reason</label>
                        <p className="detail-reason">{leave.reason}</p>
                    </div>

                    {leave.status !== 'Pending' && (
                        <>
                            <div className="detail-item">
                                <label>Processed By</label>
                                <span className="detail-value">{leave.approverName || 'N/A'}</span>
                            </div>
                            <div className="detail-item">
                                <label>Processed Date</label>
                                <span className="detail-value">
                                    {leave.approvedDate
                                        ? new Date(leave.approvedDate).toLocaleDateString()
                                        : 'N/A'}
                                </span>
                            </div>
                            {leave.rejectionReason && (
                                <div className="detail-item full-width">
                                    <label>Rejection Reason</label>
                                    <p className="detail-rejection">{leave.rejectionReason}</p>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* ✅ UPDATED — role-based action buttons */}
                {isPending && (
                    <div className="action-buttons">
                        {isManagerOrAdmin && !isOwner && (
                            <>
                                <button
                                    className="btn-success"
                                    onClick={handleApprove}
                                    disabled={processing}
                                    title="Approve this leave request"
                                >
                                    {processing ? 'Processing...' : '✓ Approve'}
                                </button>
                                <button
                                    className="btn-danger"
                                    onClick={handleRejectClick}
                                    disabled={processing}
                                    title="Reject this leave request"
                                >
                                    ✕ Reject
                                </button>
                            </>
                        )}

                        {isOwner && (
                            <button
                                className="btn-danger"
                                onClick={handleCancel}
                                disabled={cancelling}
                                title="Cancel this leave application"
                            >
                                {cancelling ? 'Cancelling...' : '✕ Cancel Application'}
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* ✅ NEW — Reject reason modal */}
            {showRejectModal && (
                <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Reject Leave Request</h3>
                            <button className="modal-close" onClick={() => setShowRejectModal(false)}>✕</button>
                        </div>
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
                                disabled={processing}
                                autoFocus
                            />
                        </div>
                        <div className="modal-footer">
                            <button
                                className="btn-secondary"
                                onClick={() => setShowRejectModal(false)}
                                disabled={processing}
                            >
                                Cancel
                            </button>
                            <button
                                className="btn-danger"
                                onClick={handleRejectConfirm}
                                disabled={processing || !rejectReason.trim()}
                            >
                                {processing ? 'Rejecting...' : 'Confirm Reject'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default LeaveDetailsPage;