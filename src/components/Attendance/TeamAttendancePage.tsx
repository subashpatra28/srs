import React, { useEffect, useState } from 'react';
import { attendanceService } from '../../services/attendanceService';
import type { AttendanceRecord, AttendanceFilter as AttendanceFilterType, AttendanceSummary } from '../../types/attendance.types';
import AttendanceFilter from './components/AttendanceFilter';
import AttendanceTable from './components/AttendanceTable';
import './TeamAttendancePage.css';

const TeamAttendancePage: React.FC = () => {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<AttendanceRecord[]>([]);
    const [summary, setSummary] = useState<AttendanceSummary | null>(null);
    const [filters, setFilters] = useState<AttendanceFilterType>({
        fromDate: new Date(new Date().setDate(1)).toISOString().split('T')[0],
        toDate: new Date().toISOString().split('T')[0],
    });

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            try {
                // ✅ filters is used here
                const result = await attendanceService.getTeamAttendance(filters);
                setData(result);

                const present = result.filter(r => r.status === 'present').length;
                const absent = result.filter(r => r.status === 'absent').length;
                const late = result.filter(r => r.status === 'late').length;

                setSummary({
                    totalDays: result.length,
                    presentDays: present,
                    absentDays: absent,
                    lateDays: late,
                    halfDays: result.filter(r => r.status === 'half-day').length,
                    leaveDays: result.filter(r => r.status === 'on-leave').length,
                    averageHours: '8h 15m',
                });
            } catch (error) {
                console.error('Failed to fetch team attendance:', error);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [filters])

    return (
        <div className="page attendance-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Team Attendance</h1>
                    <p className="page-subtitle">Monitor and manage team attendance</p>
                </div>
            </div>

            <AttendanceFilter
                filters={filters}
                onFilterChange={setFilters}
                showEmployeeFilter={true}
                showDepartmentFilter={true}
            />

            {summary && (
                <div className="stats-grid">
                    <div className="stat-card stat-present">
                        <div className="stat-value">{summary.presentDays}</div>
                        <div className="stat-label">Present</div>
                    </div>
                    <div className="stat-card stat-absent">
                        <div className="stat-value">{summary.absentDays}</div>
                        <div className="stat-label">Absent</div>
                    </div>
                    <div className="stat-card stat-late">
                        <div className="stat-value">{summary.lateDays}</div>
                        <div className="stat-label">Late</div>
                    </div>
                    <div className="stat-card stat-leave">
                        <div className="stat-value">{summary.leaveDays}</div>
                        <div className="stat-label">On Leave</div>
                    </div>
                </div>
            )}

            <div className="page-content">
                <AttendanceTable data={data} view="team" loading={loading} />
            </div>
        </div>
    );
};

export default TeamAttendancePage;