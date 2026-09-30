// src/components/Dashboard/Leaves/components/LeaveBalanceCard.tsx
import React from 'react';
import { LeaveBalance } from '../../../../types/leaves.types';
import './LeaveBalanceCard.css';

interface Props {
    data: LeaveBalance;
}

export const LeaveBalanceCard: React.FC<Props> = ({ data }) => {
    return (
        <div className="leave-balance-card">
            <div className="card-header">
                <h3>{data.type} Leave</h3>
                <span className="total-badge">{data.total} Total</span>
            </div>
            <div className="card-body">
                <div className="stat-row">
                    <span className="label">Used:</span>
                    <span className="value used">{data.used}</span>
                </div>
                <div className="stat-row">
                    <span className="label">Remaining:</span>
                    <span className="value remaining">{data.remaining}</span>
                </div>
            </div>
            <div className="progress-bar">
                <div
                    className="progress-fill"
                    style={{ width: `${(data.used / (data.total || 1)) * 100}%` }}
                ></div>
            </div>
        </div>
    );
};