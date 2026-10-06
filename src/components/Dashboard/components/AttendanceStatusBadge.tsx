// src/components/dashboard/components/AttendanceStatusBadge.tsx

import React from "react";
import type { AttendanceStatus } from "../../../types/dashboard.types";

interface AttendanceStatusBadgeProps {
    status: AttendanceStatus;
}

const STATUS_CONFIG: Record<AttendanceStatus, { label: string; className: string }> = {
    present: { label: "Present", className: "badge-present" },
    absent: { label: "Absent", className: "badge-absent" },
    late: { label: "Late", className: "badge-late" },  // ✅ ADDED
    "half-day": { label: "Half Day", className: "badge-halfday" },
    "on-leave": { label: "On Leave", className: "badge-leave" },
    holiday: { label: "Holiday", className: "badge-holiday" },
    weekend: { label: "Weekend", className: "badge-weekend" },
};

const AttendanceStatusBadge: React.FC<AttendanceStatusBadgeProps> = ({ status }) => {
    const config = STATUS_CONFIG[status];

    // ✅ ADDED: Safety check for missing config
    if (!config) {
        console.warn(`Unknown attendance status: ${status}`);
        return <span className="status-badge badge-unknown">Unknown</span>;
    }

    return <span className={`status-badge ${config.className}`}>{config.label}</span>;
};

export default AttendanceStatusBadge;