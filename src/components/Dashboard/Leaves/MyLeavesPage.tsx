// src/components/Dashboard/Leaves/MyLeavesPage.tsx
import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { leaveService } from '../../../services/leaveService';
import { LeaveRequest, LeaveBalance, LeaveStatus } from '../../../types/leaves.types';
import { StatusBadge } from './components/StatusBadge';
import { ApplyLeaveModal } from './ApplyLeaveModal';
import './MyLeavesPage.css';

export const MyLeavesPage: React.FC = () => {
    const [balances, setBalances] = useState<LeaveBalance[]>([]);
    const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
    const [filter, setFilter] = useState<LeaveStatus | 'All'>('All');
    const location = useLocation();
    const navigate = useNavigate();
    const [isModalOpen, setIsModalOpen] = useState(
        (location.state as { openApplyModal?: boolean })?.openApplyModal ?? false
    );
    const [loading, setLoading] = useState(true);

    // ✅ FIX: Define async function inside useEffect
    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            try {
                const [balData, leaveData] = await Promise.all([
                    leaveService.getBalance(),
                    leaveService.getMyLeaves()
                ]);
                setBalances(balData);
                setLeaves(leaveData);
            } catch (error) {
                console.error('Error loading leave data:', error);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, []);
    useEffect(() => {
        // Clear the navigation state after consuming it,
        // so refresh/back doesn't reopen the modal
        if (location.state?.openApplyModal) {
            window.history.replaceState({}, document.title);
        }
    }, [location.state]);
    const filteredLeaves = filter === 'All'
        ? leaves
        : leaves.filter(l => l.status === filter);

    return (
        <div className="my-leaves-container">
            <div className="page-header">
                <h2>My Leaves</h2>
                <button className="btn-primary" onClick={() => setIsModalOpen(true)}>
                    + Apply Leave
                </button>
            </div>

            {loading ? (
                <div className="loading-state">Loading...</div>
            ) : (
                <>
                    <div className="balance-grid">
                        {balances.map((b) => (
                            <div key={b.type} className="stat-card">
                                <h3>{b.type} Leave</h3>
                                <div className="stat-value">{b.remaining} <small>/ {b.total}</small></div>
                                <div className="stat-label">Remaining</div>
                            </div>
                        ))}
                    </div>

                    <div className="filter-tabs">
                        {['All', 'Pending', 'Approved', 'Rejected'].map((status) => (
                            <button
                                key={status}
                                className={`tab ${filter === status ? 'active' : ''}`}
                                onClick={() => setFilter(status as LeaveStatus | 'All')}
                            >
                                {status}
                            </button>
                        ))}
                    </div>

                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Type</th>
                                    <th>Duration</th>
                                    <th>Days</th>
                                    <th>Status</th>
                                    <th>Applied On</th>
                                    <th>Approver</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredLeaves.length > 0 ? (
                                    filteredLeaves.map((leave) => (
                                        <tr key={leave.id}>
                                            <td>{leave.type}</td>
                                            <td>{leave.startDate} to {leave.endDate}</td>
                                            <td>{leave.days}</td>
                                            <td><StatusBadge status={leave.status} /></td>
                                            <td>{leave.appliedDate}</td>
                                            <td>{leave.approverName || '-'}</td>
                                            <td>
                                                <button
                                                    className="btn-text"
                                                    onClick={() => navigate(`/leaves/${leave.id}`)}
                                                >
                                                    View
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={7} style={{ textAlign: 'center', padding: '40px' }}>
                                            No leave records found
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            {isModalOpen && (
                <ApplyLeaveModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    onSuccess={() => {
                        // Reload data on success
                        setLoading(true);
                        Promise.all([
                            leaveService.getBalance(),
                            leaveService.getMyLeaves()
                        ]).then(([balData, leaveData]) => {
                            setBalances(balData);
                            setLeaves(leaveData);
                            setLoading(false);
                        }).catch(() => setLoading(false));
                    }}
                />
            )}
        </div>
    );
};