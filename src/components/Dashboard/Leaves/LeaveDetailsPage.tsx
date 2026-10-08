// src/components/Dashboard/Leaves/LeaveDetailsPage.tsx
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { leaveService } from '../../../services/leaveService';
import { LeaveRequest } from '../../../types/leaves.types';
import { StatusBadge } from './components/StatusBadge';
import './LeaveDetailsPage.css';

// ✅ Helper to extract full error details including cause
const getFullErrorMessage = (error: unknown): { message: string; details?: string } => {
    if (error instanceof Error) {
        let details = '';

        // ✅ Access the cause property
        if ('cause' in error && error.cause) {
            const cause = error.cause as Error;
            details = cause.message;
        }

        return {
            message: error.message,
            details: details || undefined,
        };
    }

    return {
        message: String(error),
    };
};

export const LeaveDetailsPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [leave, setLeave] = useState<LeaveRequest | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<{ message: string; details?: string } | null>(null);
    const [cancelling, setCancelling] = useState(false);

    useEffect(() => {
        const fetchLeave = async () => {
            // ✅ Validate ID parameter
            if (!id || id.trim() === '') {
                setError({
                    message: 'Invalid leave ID',
                    details: 'No leave ID was provided in the URL',
                });
                setLoading(false);
                return;
            }

            setLoading(true);
            setError(null);

            try {
                // ✅ Use getDetails method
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

        if (!window.confirm('Are you sure you want to cancel this application?')) {
            return;
        }

        setCancelling(true);
        setError(null);

        try {
            await leaveService.cancel(id);
            // Navigate after successful cancellation
            setTimeout(() => {
                navigate('/leaves', {
                    state: { message: 'Leave application cancelled successfully' },
                });
            }, 500);
        } catch (err) {
            const errorInfo = getFullErrorMessage(err);
            console.error('Error cancelling leave:', err);
            setError(errorInfo);
        } finally {
            setCancelling(false);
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
                                    <p className="detail-rejection">
                                        {leave.rejectionReason}
                                    </p>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {leave.status === 'Pending' && (
                    <div className="action-buttons">
                        <button
                            className="btn-danger"
                            onClick={handleCancel}
                            disabled={cancelling}
                            title="Cancel this leave application"
                        >
                            {cancelling ? 'Cancelling...' : '✕ Cancel Application'}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default LeaveDetailsPage;