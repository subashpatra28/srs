// src/components/dashboard/components/LeaveBalanceCard.tsx

import React from "react";
import type { LeaveBalance } from "../../../types/dashboard.types";
import "./LeaveBalanceCard.css";

interface LeaveBalanceCardProps {
    balance: LeaveBalance;
}

const LeaveBalanceCard: React.FC<LeaveBalanceCardProps> = ({ balance }) => {
    const remaining = balance.total - balance.used;
    const percentUsed = balance.total > 0 ? (balance.used / balance.total) * 100 : 0;

    return (
        <div className="leave-balance-card">
            <div className="leave-balance-header">
                <span className="leave-balance-dot" style={{ background: balance.color }} />
                <span className="leave-balance-label">{balance.label}</span>
            </div>

            <div className="leave-balance-numbers">
                <span className="leave-balance-remaining">{remaining}</span>
                <span className="leave-balance-total">/ {balance.total} days left</span>
            </div>

            <div className="leave-balance-track">
                <div
                    className="leave-balance-fill"
                    style={{ width: `${percentUsed}%`, background: balance.color }}
                />
            </div>

            <span className="leave-balance-used">{balance.used} used</span>
        </div>
    );
};

export default LeaveBalanceCard;