import React from 'react';
import './Statusbadge.css';

interface Props {
    status: 'Pending' | 'Approved' | 'Rejected';
}

export const StatusBadge: React.FC<Props> = ({ status }) => {
    return (
        <span className={`status-badge status-${status.toLowerCase()}`}>
            {status}
        </span>
    );
};