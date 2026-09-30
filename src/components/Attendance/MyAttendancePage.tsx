import React, { useEffect, useState } from 'react';
import { attendanceService } from '../../services/attendanceService';
import type { AttendanceRecord, AttendanceFilter as AttendanceFilterType } from '../../types/attendance.types';
import AttendanceFilter from './components/AttendanceFilter';
import AttendanceTable from './components/AttendanceTable';
import './MyAttendancePage.css';

const MyAttendancePage: React.FC = () => {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<AttendanceRecord[]>([]);
    const [filters, setFilters] = useState<AttendanceFilterType>({
        fromDate: new Date(new Date().setDate(1)).toISOString().split('T')[0],
        toDate: new Date().toISOString().split('T')[0],
    });

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            try {
                const result = await attendanceService.getMyAttendance(filters);
                setData(result);
            } catch (error) {
                console.error('Failed to fetch attendance:', error);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [filters]); // ✅ filters is now used

    const handleExport = () => {
        attendanceService.exportData('csv', data);
    };

    return (
        <div className="page attendance-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">My Attendance</h1>
                    <p className="page-subtitle">View and track your attendance records</p>
                </div>
                <button className="btn btn-success" onClick={handleExport}>
                    Export CSV
                </button>
            </div>

            <AttendanceFilter
                filters={filters}
                onFilterChange={setFilters}
                onExport={handleExport}
            />

            <div className="page-content">
                <AttendanceTable data={data} view="my" loading={loading} />
            </div>
        </div>
    );
};

export default MyAttendancePage;