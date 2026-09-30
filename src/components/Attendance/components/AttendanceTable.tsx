import React from 'react';
import type { AttendanceRecord } from '../../../types/attendance.types';
import './AttendanceTable.css';

interface Props {
    data: AttendanceRecord[];
    view: 'my' | 'team';
    loading?: boolean;
}

const AttendanceTable: React.FC<Props> = ({ data, view, loading = false }) => {
    const getStatusClass = (status: string): string => {
        const statusMap: Record<string, string> = {
            present: 'status-present',
            absent: 'status-absent',
            late: 'status-late',
            'half-day': 'status-half-day',
            'on-leave': 'status-leave',
            weekend: 'status-weekend',
        };
        return statusMap[status] || 'status-default';
    };

    if (loading) {
        return (
            <div className="table-loading">
                <div className="loading-spinner" />
                <p>Loading attendance records...</p>
            </div>
        );
    }

    if (data.length === 0) {
        return (
            <div className="table-empty">
                <p>No attendance records found</p>
            </div>
        );
    }

    return (
        <div className="attendance-table-container">
            <table className="attendance-table">
                <thead>
                    <tr>
                        {view === 'team' && <th>Employee</th>}
                        <th>Date</th>
                        <th>Day</th>
                        <th>Check In</th>
                        <th>Check Out</th>
                        <th>Working Hours</th>
                        <th>Status</th>
                        <th>Remarks</th>
                    </tr>
                </thead>
                <tbody>
                    {data.map((record) => (
                        <tr key={record.id}>
                            {view === 'team' && (
                                <td>
                                    <div className="employee-info">
                                        <div className="employee-avatar">
                                            {record.employeeName?.charAt(0) || 'E'}
                                        </div>
                                        <span>{record.employeeName}</span>
                                    </div>
                                </td>
                            )}
                            <td>{record.date}</td>
                            <td>{record.day}</td>
                            <td>{record.checkIn || '-'}</td>
                            <td>{record.checkOut || '-'}</td>
                            <td>{record.workingHours || '-'}</td>
                            <td>
                                <span className={`status-badge ${getStatusClass(record.status)}`}>
                                    {record.status}
                                </span>
                            </td>
                            <td>{record.remarks || '-'}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default AttendanceTable;