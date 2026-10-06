// src/components/Dashboard/Leaves/LeaveDetailsPage.tsx
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { leaveService } from '../../../services/leaveService';
import { LeaveRequest } from '../../../types/leaves.types';
import { StatusBadge } from './components/StatusBadge';
import './LeaveDetailsPage.css';

export const LeaveDetailsPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [leave, setLeave] = useState<LeaveRequest | null>(null);
    const [loading, setLoading] = useState(true);
    const [cancelling, setCancelling] = useState(false);

    useEffect(() => {
        const fetchLeave = async () => {
            if (!id) return;
            setLoading(true);
            try {
                const data = await leaveService.getDetails(id);   // ✅ was getLeaveById(id)
                setLeave(data ?? null);
            } catch (error) {
                console.error('Error fetching leave details:', error);
                setLeave(null);
            } finally {
                setLoading(false);
            }
        };

        fetchLeave();
    }, [id]);

    const handleCancel = async () => {
        if (!id) return;
        if (window.confirm('Are you sure you want to cancel this application?')) {
            setCancelling(true);
            try {
                await leaveService.cancel(id);   // ✅ now actually wired up, was a no-op comment before
                navigate('/leaves');
            } catch (error) {
                console.error('Error cancelling leave:', error);
                alert('Failed to cancel leave application');
            } finally {
                setCancelling(false);
            }
        }
    };

    if (loading) {
        return <div className="loading-state">Loading...</div>;
    }

    if (!leave) {
        return (
            <div className="details-container">
                <div className="error-state">
                    <h2>Leave Request Not Found</h2>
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
                    <h2>{leave.type} Leave Request</h2>
                    <StatusBadge status={leave.status} />
                </div>

                <div className="details-grid">
                    <div className="detail-item">
                        <label>Employee</label>
                        <span>{leave.employeeName}</span>
                    </div>
                    <div className="detail-item">
                        <label>Employee ID</label>
                        <span>{leave.employeeId}</span>
                    </div>
                    <div className="detail-item">
                        <label>Leave Type</label>
                        <span>{leave.type}</span>
                    </div>
                    <div className="detail-item">
                        <label>Duration</label>
                        <span>{leave.startDate} to {leave.endDate}</span>
                    </div>
                    <div className="detail-item">
                        <label>Total Days</label>
                        <span>{leave.days}</span>
                    </div>
                    <div className="detail-item">
                        <label>Applied On</label>
                        <span>{leave.appliedDate}</span>
                    </div>

                    <div className="detail-item full">
                        <label>Reason</label>
                        <span>{leave.reason}</span>
                    </div>

                    {leave.status !== 'Pending' && (
                        <>
                            <div className="detail-item">
                                <label>Processed By</label>
                                <span>{leave.approverName || 'N/A'}</span>
                            </div>
                            <div className="detail-item">
                                <label>Processed Date</label>
                                <span>{leave.approvedDate || 'N/A'}</span>
                            </div>
                            {leave.rejectionReason && (
                                <div className="detail-item full">
                                    <label>Rejection Reason</label>
                                    <span className="text-danger">{leave.rejectionReason}</span>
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
                        >
                            {cancelling ? 'Cancelling...' : 'Cancel Application'}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};