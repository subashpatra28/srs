// src/components/Dashboard/Reports/ReportsDashboardPage.tsx
import React, { useEffect, useState } from 'react';
import { reportsService } from '../../../services/reportsService';
import {
    AttendanceSummary,
    MonthlyOverview,
    LeaveReport,
    DepartmentStats,
    ReportType,
    TimeRange,
    ChartData,
    ReportFilters,
} from '../../../types/reports.types';
import './ReportsDashboardPage.css';

export const ReportsDashboardPage: React.FC = () => {
    const [attendanceSummary, setAttendanceSummary] = useState<AttendanceSummary | null>(null);
    const [monthlyOverview, setMonthlyOverview] = useState<MonthlyOverview | null>(null);
    const [leaveReport, setLeaveReport] = useState<LeaveReport | null>(null);
    const [departmentStats, setDepartmentStats] = useState<DepartmentStats[]>([]);
    const [attendanceChart, setAttendanceChart] = useState<ChartData[]>([]);
    const [leaveChart, setLeaveChart] = useState<ChartData[]>([]);
    const [selectedReportType, setSelectedReportType] = useState<ReportType>('attendance');
    const [timeRange, setTimeRange] = useState<TimeRange>('month');

    // ✅ FIX: Add state for custom date range
    const [startDate, setStartDate] = useState<string>('');
    const [endDate, setEndDate] = useState<string>('');

    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            try {
                const [
                    attendance,
                    monthly,
                    leave,
                    departments,
                    attChart,
                    leaveChartData,
                ] = await Promise.all([
                    reportsService.getAttendanceSummary(),
                    reportsService.getMonthlyOverview(),
                    reportsService.getLeaveReport(),
                    reportsService.getDepartmentStats(),
                    reportsService.getAttendanceChart(timeRange),
                    reportsService.getLeaveChart(timeRange),
                ]);
                setAttendanceSummary(attendance);
                setMonthlyOverview(monthly);
                setLeaveReport(leave);
                setDepartmentStats(departments);
                setAttendanceChart(attChart);
                setLeaveChart(leaveChartData);
            } catch (error) {
                console.error('Error loading reports:', error);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [timeRange]);

    const handleExport = async () => {
        setExporting(true);
        try {
            const filters: ReportFilters = {
                type: selectedReportType,
                timeRange: timeRange,
                // ✅ FIX: Include custom dates when timeRange is 'custom'
                ...(timeRange === 'custom' && {
                    startDate: startDate || undefined,
                    endDate: endDate || undefined,
                }),
            };
            await reportsService.exportReport(selectedReportType, filters);
            alert('Report exported successfully!');
        } catch (error) {
            console.error('Error exporting:', error);
            alert('Failed to export report');
        } finally {
            setExporting(false);
        }
    };

    // ✅ FIX: Validate custom date range
    const isCustomDateValid = () => {
        if (timeRange !== 'custom') return true;
        return startDate && endDate && new Date(startDate) <= new Date(endDate);
    };

    if (loading) {
        return <div className="loading-state">Loading reports...</div>;
    }

    return (
        <div className="reports-dashboard-container">
            <div className="page-header">
                <h2>Reports & Analytics</h2>
                <div className="header-actions">
                    <div className="time-range-container">
                        <select
                            value={timeRange}
                            onChange={(e) => {
                                setTimeRange(e.target.value as TimeRange);
                                // Reset dates when switching away from custom
                                if (e.target.value !== 'custom') {
                                    setStartDate('');
                                    setEndDate('');
                                }
                            }}
                            className="time-range-selector"
                        >
                            <option value="today">Today</option>
                            <option value="week">This Week</option>
                            <option value="month">This Month</option>
                            <option value="quarter">This Quarter</option>
                            <option value="year">This Year</option>
                            <option value="custom">Custom Range</option>
                        </select>

                        {/* ✅ FIX: Show date pickers when custom range is selected */}
                        {timeRange === 'custom' && (
                            <div className="custom-date-range">
                                <input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    className="date-input"
                                    placeholder="Start Date"
                                    max={endDate || new Date().toISOString().split('T')[0]}
                                />
                                <span className="date-separator">to</span>
                                <input
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className="date-input"
                                    placeholder="End Date"
                                    min={startDate}
                                    max={new Date().toISOString().split('T')[0]}
                                />
                                {!isCustomDateValid() && (startDate || endDate) && (
                                    <span className="date-error">
                                        End date must be after start date
                                    </span>
                                )}
                            </div>
                        )}
                    </div>

                    <button
                        className="btn-primary"
                        onClick={handleExport}
                        disabled={exporting || (timeRange === 'custom' && !isCustomDateValid())}
                    >
                        {exporting ? 'Exporting...' : 'Export All'}
                    </button>
                </div>
            </div>

            {/* Quick Report Cards */}
            <div className="quick-stats-grid">
                <div className="stat-card">
                    <div className="stat-icon attendance">📊</div>
                    <div className="stat-content">
                        <h3>Today's Attendance</h3>
                        <div className="stat-value">{attendanceSummary?.attendanceRate}%</div>
                        <div className="stat-detail">
                            {attendanceSummary?.presentToday} / {attendanceSummary?.totalEmployees} Present
                        </div>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon month">📅</div>
                    <div className="stat-content">
                        <h3>This Month</h3>
                        <div className="stat-value">{monthlyOverview?.averageAttendance}%</div>
                        <div className="stat-detail">Avg. Attendance Rate</div>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon leave">️</div>
                    <div className="stat-content">
                        <h3>Pending Leaves</h3>
                        <div className="stat-value">{leaveReport?.pendingRequests}</div>
                        <div className="stat-detail">Awaiting Approval</div>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon department">🏢</div>
                    <div className="stat-content">
                        <h3>Departments</h3>
                        <div className="stat-value">{departmentStats.length}</div>
                        <div className="stat-detail">Active Departments</div>
                    </div>
                </div>
            </div>

            {/* Report Type Selector */}
            <div className="report-type-selector">
                <button
                    className={selectedReportType === 'attendance' ? 'active' : ''}
                    onClick={() => setSelectedReportType('attendance')}
                >
                    Attendance Reports
                </button>
                <button
                    className={selectedReportType === 'leave' ? 'active' : ''}
                    onClick={() => setSelectedReportType('leave')}
                >
                    Leave Reports
                </button>
                <button
                    className={selectedReportType === 'employee' ? 'active' : ''}
                    onClick={() => setSelectedReportType('employee')}
                >
                    Employee Reports
                </button>
                <button
                    className={selectedReportType === 'department' ? 'active' : ''}
                    onClick={() => setSelectedReportType('department')}
                >
                    Department Analytics
                </button>
            </div>

            {/* Charts Section */}
            <div className="charts-section">
                <div className="chart-card">
                    <div className="chart-header">
                        <h3>Attendance Overview</h3>
                    </div>
                    <div className="chart-body">
                        <div className="bar-chart">
                            {attendanceChart.map((data, index) => (
                                <div key={index} className="bar-item">
                                    <div
                                        className="bar"
                                        style={{
                                            height: `${(data.value / 150) * 100}%`,
                                            backgroundColor: data.color || 'var(--accent-color)',
                                        }}
                                    >
                                        <span className="bar-value">{data.value}</span>
                                    </div>
                                    <span className="bar-label">{data.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="chart-card">
                    <div className="chart-header">
                        <h3>Leave Distribution</h3>
                    </div>
                    <div className="chart-body">
                        <div className="pie-chart">
                            {leaveChart.map((data, index) => (
                                <div key={index} className="pie-item">
                                    <div
                                        className="pie-segment"
                                        style={{
                                            backgroundColor: data.color,
                                            flex: data.value,
                                        }}
                                    >
                                        <span className="pie-label">{data.label}</span>
                                        <span className="pie-value">{data.value}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="pie-legend">
                            {leaveChart.map((data, index) => (
                                <div key={index} className="legend-item">
                                    <span
                                        className="legend-color"
                                        style={{ backgroundColor: data.color }}
                                    ></span>
                                    <span>{data.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Department Stats Table */}
            <div className="department-stats-card">
                <div className="card-header">
                    <h3>Department-wise Statistics</h3>
                </div>
                <div className="card-body">
                    <table>
                        <thead>
                            <tr>
                                <th>Department</th>
                                <th>Employees</th>
                                <th>Present Today</th>
                                <th>Attendance Rate</th>
                                <th>Leave Utilization</th>
                                <th>Avg. Work Hours</th>
                            </tr>
                        </thead>
                        <tbody>
                            {departmentStats.map((dept) => (
                                <tr key={dept.department}>
                                    <td>{dept.department}</td>
                                    <td>{dept.totalEmployees}</td>
                                    <td>{dept.presentToday}</td>
                                    <td>
                                        <div className="progress-bar">
                                            <div
                                                className="progress-fill"
                                                style={{ width: `${dept.attendanceRate}%` }}
                                            ></div>
                                            <span>{dept.attendanceRate}%</span>
                                        </div>
                                    </td>
                                    <td>
                                        <div className="progress-bar">
                                            <div
                                                className="progress-fill leave"
                                                style={{ width: `${dept.leaveUtilization}%` }}
                                            ></div>
                                            <span>{dept.leaveUtilization}%</span>
                                        </div>
                                    </td>
                                    <td>{dept.averageWorkHours}h</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};