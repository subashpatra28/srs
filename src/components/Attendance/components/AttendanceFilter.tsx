import React from 'react';
import type { AttendanceFilter as AttendanceFilterType } from '../../../types/attendance.types';
import './AttendanceFilter.css';

interface Props {
    filters: AttendanceFilterType;
    onFilterChange: (filters: AttendanceFilterType) => void;
    showEmployeeFilter?: boolean;
    showDepartmentFilter?: boolean;
    onExport?: () => void;
}

const AttendanceFilter: React.FC<Props> = ({
    filters,
    onFilterChange,
    showEmployeeFilter = false,
    showDepartmentFilter = false,
    onExport,
}) => {
    const handleChange = (field: keyof AttendanceFilterType, value: string) => {
        onFilterChange({ ...filters, [field]: value });
    };

    return (
        <div className="attendance-filter">
            <div className="filter-group">
                <label>From Date</label>
                <input
                    type="date"
                    value={filters.fromDate}
                    onChange={(e) => handleChange('fromDate', e.target.value)}
                />
            </div>

            <div className="filter-group">
                <label>To Date</label>
                <input
                    type="date"
                    value={filters.toDate}
                    onChange={(e) => handleChange('toDate', e.target.value)}
                />
            </div>

            {showEmployeeFilter && (
                <div className="filter-group">
                    <label>Employee</label>
                    <select
                        value={filters.employeeId || ''}
                        onChange={(e) => handleChange('employeeId', e.target.value)}
                    >
                        <option value="">All Employees</option>
                        <option value="EMP100">John Doe</option>
                        <option value="EMP101">Jane Smith</option>
                        <option value="EMP102">Mike Johnson</option>
                    </select>
                </div>
            )}

            {showDepartmentFilter && (
                <div className="filter-group">
                    <label>Department</label>
                    <select
                        value={filters.departmentId || ''}
                        onChange={(e) => handleChange('departmentId', e.target.value)}
                    >
                        <option value="">All Departments</option>
                        <option value="IT">IT</option>
                        <option value="HR">HR</option>
                        <option value="Finance">Finance</option>
                    </select>
                </div>
            )}

            <div className="filter-actions">
                <button className="btn btn-primary">Apply Filter</button>
                {onExport && (
                    <button className="btn btn-success" onClick={onExport}>
                        Export CSV
                    </button>
                )}
            </div>
        </div>
    );
};

export default AttendanceFilter;