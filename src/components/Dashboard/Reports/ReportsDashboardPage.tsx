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
    EmployeeReport,
} from '../../../types/reports.types';
import './ReportsDashboardPage.css';

export const ReportsDashboardPage: React.FC = () => {
    const [attendanceSummary, setAttendanceSummary] = useState<AttendanceSummary | null>(null);
    const [monthlyOverview, setMonthlyOverview] = useState<MonthlyOverview | null>(null);
    const [leaveReport, setLeaveReport] = useState<LeaveReport | null>(null);
    const [departmentStats, setDepartmentStats] = useState<DepartmentStats[]>([]);
    const [departments, setDepartments] = useState<string[]>([]);
    const [selectedDepartment, setSelectedDepartment] = useState('');
    const [attendanceChart, setAttendanceChart] = useState<ChartData[]>([]);
    const [leaveChart, setLeaveChart] = useState<ChartData[]>([]);
    const [employeeReport, setEmployeeReport] = useState<EmployeeReport[]>([]);
    const [selectedReportType, setSelectedReportType] = useState<ReportType>('attendance');
    const [timeRange, setTimeRange] = useState<TimeRange>('month');
    const [startDate, setStartDate] = useState<string>('');
    const [endDate, setEndDate] = useState<string>('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [exporting, setExporting] = useState(false);
    const [exportFormat, setExportFormat] = useState<'csv' | 'xlsx' | 'pdf'>('pdf');

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            setError(null);

            try {
                // ✅ Use correct method names
                const [
                    attendance,
                    monthly,
                    leave,
                    departments,
                    departmentNames,
                    attChart,
                    leaveChartData,
                    empReport,
                ] = await Promise.all([
                    reportsService.getAttendanceSummary(),
                    reportsService.getMonthlyOverview(),
                    reportsService.getLeaveReport(),
                    reportsService.getDepartmentStats(),
                    reportsService.getDepartments(),
                    reportsService.getAttendanceChart(timeRange),
                    reportsService.getLeaveChart(timeRange),
                    reportsService.getEmployeeReport(selectedDepartment || undefined),
                ]);

                setAttendanceSummary(attendance);
                setMonthlyOverview(monthly);
                setLeaveReport(leave);
                setDepartmentStats(departments);
                setDepartments(departmentNames);
                setAttendanceChart(attChart);
                setLeaveChart(leaveChartData);
                setEmployeeReport(empReport);
            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : 'Failed to load reports';
                console.error('Error loading reports:', err);
                setError(errorMessage);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [timeRange, selectedDepartment]);

    const handleExport = async () => {
        if (!isCustomDateValid()) {
            setError('Please select valid dates for custom range');
            return;
        }

        setExporting(true);
        setError(null);

        try {
            // ✅ FIXED: Don't include 'type' in filters
            const filters: Omit<ReportFilters, 'type'> = {
                timeRange: timeRange,
                ...(timeRange === 'custom' && startDate && endDate
                    ? {
                        startDate,
                        endDate,
                    }
                    : {}),
            };

            const result = await reportsService.exportReport(selectedReportType, filters, exportFormat);

            if (result.success) {
                // File download handled in service
            } else {
                setError(result.message || 'Failed to export report');
            }
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to export report';
            console.error('Error exporting:', err);
            setError(errorMessage);
        } finally {
            setExporting(false);
        }
    };

    const isCustomDateValid = (): boolean => {
        if (timeRange !== 'custom') return true;
        if (!startDate || !endDate) return false;
        return new Date(startDate) <= new Date(endDate);
    };

    if (loading) {
        return (
            <div className="reports-dashboard-container">
                <div className="loading-state" role="status" aria-live="polite">Loading reports...</div>
            </div>
        );
    }

    return (
        <div className="reports-dashboard-container">
            <div className="page-header">
                <div>
                    <h2>Reports & Analytics</h2>
                    <p className="page-subtitle">View comprehensive attendance and leave analytics</p>
                </div>

                <div className="header-actions">
                    <div className="time-range-container">
                        <select
                            value={timeRange}
                            onChange={(e) => {
                                setTimeRange(e.target.value as TimeRange);
                                if (e.target.value !== 'custom') {
                                    setStartDate('');
                                    setEndDate('');
                                }
                            }}
                            className="time-range-selector"
                            title="Select time range for reports"
                        >
                            <option value="today">Today</option>
                            <option value="week">This Week</option>
                            <option value="month">This Month</option>
                            <option value="quarter">This Quarter</option>
                            <option value="year">This Year</option>
                            <option value="custom">Custom Range</option>
                        </select>

                        {timeRange === 'custom' && (
                            <div className="custom-date-range">
                                <label htmlFor="start-date">From:</label>
                                <input
                                    id="start-date"
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    className="date-input"
                                    max={endDate || new Date().toISOString().split('T')[0]}
                                />
                                <span className="date-separator">to</span>
                                <label htmlFor="end-date">To:</label>
                                <input
                                    id="end-date"
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className="date-input"
                                    min={startDate}
                                    max={new Date().toISOString().split('T')[0]}
                                />
                                {!isCustomDateValid() && (startDate || endDate) && (
                                    <span className="date-error">
                                        ⚠️ End date must be after start date
                                    </span>
                                )}
                            </div>
                        )}
                        <label className="department-filter-label">
                            <span>Department</span>
                            <select value={selectedDepartment} onChange={(event) => setSelectedDepartment(event.target.value)} aria-label="Filter reports by department">
                                <option value="">All departments</option>
                                {departments.map((department) => <option key={department} value={department}>{department}</option>)}
                            </select>
                        </label>
                    </div>

                    <button
                        className="btn-primary"
                        onClick={handleExport}
                        disabled={exporting || (timeRange === 'custom' && !isCustomDateValid())}
                        title={`Export report as ${exportFormat.toUpperCase()}`}
                        aria-busy={exporting}
                    >
                        {exporting ? 'Exporting...' : '⬇️ Export'}
                    </button>
                    <label className="export-format-label">
                        <span>Format</span>
                        <select value={exportFormat} onChange={(event) => setExportFormat(event.target.value as 'csv' | 'xlsx' | 'pdf')} disabled={exporting} aria-label="Export format">
                            <option value="pdf">PDF</option>
                            <option value="xlsx">Excel</option>
                            <option value="csv">CSV</option>
                        </select>
                    </label>
                </div>
            </div>

            {error && (
                <div className="error-alert" role="alert" aria-live="assertive">
                    <p>{error}</p>
                    <button onClick={() => setError(null)}>✕</button>
                </div>
            )}

            {/* Quick Report Cards */}
            <div className="quick-stats-grid">
                <div className="stat-card">
                    <div className="stat-icon attendance">📊</div>
                    <div className="stat-content">
                        <h3>Today's Attendance</h3>
                        <div className="stat-value">
                            {attendanceSummary?.attendanceRate ?? 0}%
                        </div>
                        <div className="stat-detail">
                            {attendanceSummary?.presentToday} / {attendanceSummary?.totalEmployees} Present
                        </div>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon month">📅</div>
                    <div className="stat-content">
                        <h3>This Month</h3>
                        <div className="stat-value">
                            {monthlyOverview?.averageAttendance ?? 0}%
                        </div>
                        <div className="stat-detail">Avg. Attendance Rate</div>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon leave">🏖️</div>
                    <div className="stat-content">
                        <h3>Pending Leaves</h3>
                        <div className="stat-value">{leaveReport?.pendingRequests ?? 0}</div>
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
                    title="View attendance reports"
                    aria-pressed={selectedReportType === 'attendance'}
                >
                    Attendance Reports
                </button>
                <button
                    className={selectedReportType === 'leave' ? 'active' : ''}
                    onClick={() => setSelectedReportType('leave')}
                    title="View leave reports"
                    aria-pressed={selectedReportType === 'leave'}
                >
                    Leave Reports
                </button>
                <button
                    className={selectedReportType === 'employee' ? 'active' : ''}
                    onClick={() => setSelectedReportType('employee')}
                    title="View employee reports"
                    aria-pressed={selectedReportType === 'employee'}
                >
                    Employee Reports
                </button>
                <button
                    className={selectedReportType === 'department' ? 'active' : ''}
                    onClick={() => setSelectedReportType('department')}
                    title="View department analytics"
                    aria-pressed={selectedReportType === 'department'}
                >
                    Department Analytics
                </button>
            </div>

            {/* ✅ Conditional Content Based on selectedReportType */}

            {/* Attendance Report Content */}
            {selectedReportType === 'attendance' && (
                <div className="report-content">
                    <div className="charts-section">
                        <div className="chart-card">
                            <div className="chart-header">
                                <h3>Attendance Overview</h3>
                            </div>
                            <div className="chart-body">
                                {attendanceChart.length > 0 ? (
                                    <div className="bar-chart">
                                        {attendanceChart.map((data, index) => (
                                            <div key={index} className="bar-item">
                                                <div
                                                    className="bar"
                                                    style={{
                                                        height: `${(data.value / 150) * 100}%`,
                                                        backgroundColor:
                                                            data.color || 'var(--accent-color)',
                                                    }}
                                                    title={`${data.label}: ${data.value}`}
                                                >
                                                    <span className="bar-value">{data.value}</span>
                                                </div>
                                                <span className="bar-label">{data.label}</span>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="no-data" role="status">No attendance data available</div>
                                )}
                            </div>
                        </div>

                        <div className="chart-card">
                            <div className="chart-header">
                                <h3>Attendance Summary</h3>
                            </div>
                            <div className="chart-body">
                                {attendanceSummary ? (
                                    <div className="summary-grid">
                                        <div className="summary-item">
                                            <div className="summary-value">
                                                {attendanceSummary.presentToday}
                                            </div>
                                            <div className="summary-label">Present</div>
                                        </div>
                                        <div className="summary-item">
                                            <div className="summary-value">
                                                {attendanceSummary.absentToday}
                                            </div>
                                            <div className="summary-label">Absent</div>
                                        </div>
                                        <div className="summary-item">
                                            <div className="summary-value">
                                                {attendanceSummary.lateToday}
                                            </div>
                                            <div className="summary-label">Late</div>
                                        </div>
                                        <div className="summary-item">
                                            <div className="summary-value">
                                                {attendanceSummary.onLeave}
                                            </div>
                                            <div className="summary-label">On Leave</div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="no-data" role="status">No summary data available</div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Leave Report Content */}
            {selectedReportType === 'leave' && (
                <div className="report-content">
                    <div className="charts-section">
                        <div className="chart-card">
                            <div className="chart-header">
                                <h3>Leave Distribution</h3>
                            </div>
                            <div className="chart-body">
                                {leaveChart.length > 0 ? (
                                    <>
                                        <div className="pie-chart">
                                            {leaveChart.map((data, index) => (
                                                <div key={index} className="pie-item">
                                                    <div
                                                        className="pie-segment"
                                                        style={{
                                                            backgroundColor: data.color,
                                                            flex: data.value,
                                                        }}
                                                        title={`${data.label}: ${data.value}`}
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
                                    </>
                                ) : (
                                    <div className="no-data" role="status">No leave data available</div>
                                )}
                            </div>
                        </div>

                        <div className="chart-card">
                            <div className="chart-header">
                                <h3>Leave Summary</h3>
                            </div>
                            <div className="chart-body">
                                {leaveReport ? (
                                    <div className="summary-grid">
                                        <div className="summary-item">
                                            <div className="summary-value">
                                                {leaveReport.totalRequests}
                                            </div>
                                            <div className="summary-label">Total Requests</div>
                                        </div>
                                        <div className="summary-item">
                                            <div className="summary-value">
                                                {leaveReport.pendingRequests}
                                            </div>
                                            <div className="summary-label">Pending</div>
                                        </div>
                                        <div className="summary-item">
                                            <div className="summary-value">
                                                {leaveReport.approvedRequests}
                                            </div>
                                            <div className="summary-label">Approved</div>
                                        </div>
                                        <div className="summary-item">
                                            <div className="summary-value">
                                                {leaveReport.rejectedRequests}
                                            </div>
                                            <div className="summary-label">Rejected</div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="no-data" role="status">No leave summary available</div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Employee Report Content */}
            {selectedReportType === 'employee' && (
                <div className="report-content">
                    <div className="employee-report-card">
                        <div className="card-header">
                            <h3>Employee Attendance Report</h3>
                        </div>
                        <div className="card-body">
                            {employeeReport.length > 0 ? (
                                <div className="table-container">
                                    <table>
                                        <thead>
                                            <tr>
                                                <th>Employee ID</th>
                                                <th>Name</th>
                                                <th>Department</th>
                                                <th>Present Days</th>
                                                <th>Absent Days</th>
                                                <th>Late Days</th>
                                                <th>Leave Days</th>
                                                <th>Attendance Rate</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {employeeReport.map((emp) => (
                                                <tr key={emp.employeeId}>
                                                    <td>{emp.employeeId}</td>
                                                    <td>{emp.employeeName}</td>
                                                    <td>{emp.department}</td>
                                                    <td>{emp.presentDays}</td>
                                                    <td>{emp.absentDays}</td>
                                                    <td>{emp.lateDays}</td>
                                                    <td>{emp.leaveDays}</td>
                                                    <td>
                                                        <div className="progress-bar">
                                                            <div
                                                                className="progress-fill"
                                                                style={{
                                                                    width: `${emp.attendanceRate}%`,
                                                                }}
                                                            ></div>
                                                            <span>{emp.attendanceRate}%</span>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="no-data">No employee data available</div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Department Report Content */}
            {selectedReportType === 'department' && (
                <div className="report-content">
                    <div className="department-stats-card">
                        <div className="card-header">
                            <h3>Department-wise Statistics</h3>
                        </div>
                        <div className="card-body">
                            {departmentStats.length > 0 ? (
                                <div className="table-container">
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
                                                                style={{
                                                                    width: `${dept.attendanceRate}%`,
                                                                }}
                                                            ></div>
                                                            <span>{dept.attendanceRate}%</span>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div className="progress-bar">
                                                            <div
                                                                className="progress-fill leave"
                                                                style={{
                                                                    width: `${dept.leaveUtilization}%`,
                                                                }}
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
                            ) : (
                                <div className="no-data">No department data available</div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ReportsDashboardPage;
