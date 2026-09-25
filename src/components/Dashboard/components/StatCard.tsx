// src/components/dashboard/components/StatCard.tsx

import React from "react";
import type { ReactNode } from "react";
import "./StatCard.css";

interface StatCardProps {
    icon: ReactNode;
    label: string;
    value: string | number;
    subtext?: string;
    accentColor: string;
}

const StatCard: React.FC<StatCardProps> = ({ icon, label, value, subtext, accentColor }) => {
    return (
        <div className="stat-card">
            <div className="stat-card-icon" style={{ background: `${accentColor}1a`, color: accentColor }}>
                {icon}
            </div>
            <div className="stat-card-body">
                <span className="stat-card-label">{label}</span>
                <span className="stat-card-value">{value}</span>
                {subtext && <span className="stat-card-subtext">{subtext}</span>}
            </div>
        </div>
    );
};

export default StatCard;