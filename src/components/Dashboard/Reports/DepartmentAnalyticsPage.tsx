// src/components/Dashboard/Reports/DepartmentAnalyticsPage.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { reportsService } from '../../../services/reportsService';
import {
    DepartmentStats,
    DepartmentComparison,
    ReportFilters,
    ReportType,
    TimeRange,
} from '../../../types/reports.types';
import './DepartmentAnalyticsPage.css';

export const DepartmentAnalyticsPage: React.FC = () => {
    const navigate = useNavigate();
    const [departments, setDepartments] = useState<string[]>([]);
    const [selectedDepartment, setSelectedDepartment] = useState<string>('All');
    const [departmentStats, setDepartmentStats] = useState<DepartmentStats[]>([]);
    const [comparison, setComparison] = useState<DepartmentComparison[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [exporting, setExporting] = useState(false);
    const [timeRange, setTimeRange] = useState<TimeRange>('month');
    const [startDate, setStartDate] = useState<string>('');
    const [endDate, setEndDate] = useState<string>('');

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            setError(null);
            try {
                // ✅ Use correct method names
                const [depts, stats, comp] = await Promise.all([
                    reportsService.getDepartments(),
                    reportsService.getDepartmentStats(),
                    reportsService.getDepartmentComparison(),
                ]);
                setDepartments(depts);
                setDepartmentStats(stats);
                setComparison(comp);
            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : 'Failed to load department analytics';
                console.error('Error loading department analytics:', err);
                setError(errorMessage);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, []);

    const filteredStats =
        selectedDepartment === 'All'
            ? departmentStats
            : departmentStats.filter((d) => d.department === selectedDepartment);

    const handleExport = async () => {
        if (!startDate && !endDate && timeRange === 'custom') {
            setError('Please select both start and end dates for custom range');
            return;
        }

        setExporting(true);
        setError(null);

        try {
            // ✅ Properly typed filters object
            const filters: ReportFilters = {
                type: 'attendance' as ReportType,
                timeRange: timeRange,
                department:
                    selectedDepartment === 'All' ? undefined : selectedDepartment,
                startDate: timeRange === 'custom' ? startDate : undefined,
                endDate: timeRange === 'custom' ? endDate : undefined,
            };

            const result = await reportsService.exportReport('attendance', filters, 'pdf');

            if (result.success) {
                // File download is handled automatically in the service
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

    // ✅ Properly typed getAverageMetric function
    const getAverageMetric = (key: keyof DepartmentStats): string => {
        if (filteredStats.length === 0) return '0';

        const sum = filteredStats.reduce((acc, curr) => {
            const value = curr[key];
            // ✅ Ensure we're working with numbers
            return acc + (typeof value === 'number' ? value : 0);
        }, 0);

        return (sum / filteredStats.length).toFixed(1);
    };

    if (loading) {
        return (
            <div className="department-analytics-container">
                <div className="loading-state">Loading department analytics...</div>
            </div>
        );
    }

    return (
        <div className="department-analytics-container">
            <div className="page-header-section">
                <div className="page-header">
                    <button className="back-btn" onClick={() => navigate('/reports')}>
                        ← Back to Reports
                    </button>
                    <div>
                        <h2>Department Analytics</h2>
                        <p className="page-subtitle">
                            Analyze department performance and statistics
                        </p>
                    </div>
                </div>

                <div className="header-actions">
                    <select
                        value={selectedDepartment}
                        onChange={(e) => setSelectedDepartment(e.target.value)}
                        className="department-selector"
                        title="Filter by department"
                    >
                        <option value="All">All Departments</option>
                        {departments.map((dept) => (
                            <option key={dept} value={dept}>
                                {dept}
                            </option>
                        ))}
                    </select>

                    <button
                        className="btn-primary"
                        onClick={handleExport}
                        disabled={exporting}
                        title="Export department report"
                    >
                        {exporting ? 'Exporting...' : '⬇️ Export Report'}
                    </button>
                </div>
            </div>

            {error && (
                <div className="error-alert">
                    <p>{error}</p>
                    <button onClick={() => setError(null)}>✕</button>
                </div>
            )}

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
                        <label htmlFor="start-date">Start Date:</label>
                        <input
                            id="start-date"
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="date-input"
                        />
                        <span className="date-separator">to</span>
                        <label htmlFor="end-date">End Date:</label>
                        <input
                            id="end-date"
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="date-input"
                        />
                    </div>
                )}
            </div>

            {/* Key Metrics */}
            <div className="metrics-grid">
                <div className="metric-card">
                    <div className="metric-icon">👥</div>
                    <div className="metric-content">
                        <h3>Total Employees</h3>
                        <div className="metric-value">
                            {filteredStats.reduce((acc, curr) => acc + curr.totalEmployees, 0)}
                        </div>
                        <div className="metric-label">
                            Across {filteredStats.length} Department{filteredStats.length !== 1 ? 's' : ''}
                        </div>
                    </div>
                </div>

                <div className="metric-card">
                    <div className="metric-icon">📈</div>
                    <div className="metric-content">
                        <h3>Avg. Attendance Rate</h3>
                        <div className="metric-value">{getAverageMetric('attendanceRate')}%</div>
                        <div className="metric-label">This Period</div>
                    </div>
                </div>

                <div className="metric-card">
                    <div className="metric-icon">🏖️</div>
                    <div className="metric-content">
                        <h3>Leave Utilization</h3>
                        <div className="metric-value">{getAverageMetric('leaveUtilization')}%</div>
                        <div className="metric-label">Average Across Depts</div>
                    </div>
                </div>

                <div className="metric-card">
                    <div className="metric-icon">⏱️</div>
                    <div className="metric-content">
                        <h3>Avg. Work Hours</h3>
                        <div className="metric-value">{getAverageMetric('averageWorkHours')}h</div>
                        <div className="metric-label">Daily Average</div>
                    </div>
                </div>
            </div>

            {/* Department Comparison Chart */}
            {comparison.length > 0 && (
                <div className="comparison-chart-card">
                    <div className="card-header">
                        <h3>Department Performance Comparison</h3>
                    </div>
                    <div className="card-body">
                        <div className="comparison-chart">
                            {comparison.map((dept, index) => (
                                <div key={`${dept.department}-${index}`} className="comparison-bar">
                                    <div className="comparison-label">{dept.department}</div>
                                    <div className="comparison-bars">
                                        <div
                                            className="comparison-bar-fill attendance"
                                            style={{ width: `${dept.attendanceRate}%` }}
                                            title={`Attendance: ${dept.attendanceRate}%`}
                                        >
                                            <span>{dept.attendanceRate}%</span>
                                        </div>
                                        <div
                                            className="comparison-bar-fill leave"
                                            style={{ width: `${dept.leaveUtilization}%` }}
                                            title={`Leave: ${dept.leaveUtilization}%`}
                                        >
                                            <span>{dept.leaveUtilization}%</span>
                                        </div>
                                        <div
                                            className="comparison-bar-fill productivity"
                                            style={{ width: `${dept.productivity}%` }}
                                            title={`Productivity: ${dept.productivity}%`}
                                        >
                                            <span>{dept.productivity}%</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="chart-legend">
                            <div className="legend-item">
                                <span className="legend-color attendance"></span>
                                <span>Attendance Rate</span>
                            </div>
                            <div className="legend-item">
                                <span className="legend-color leave"></span>
                                <span>Leave Utilization</span>
                            </div>
                            <div className="legend-item">
                                <span className="legend-color productivity"></span>
                                <span>Productivity</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Detailed Stats Table */}
            {filteredStats.length > 0 ? (
                <div className="detailed-stats-card">
                    <div className="card-header">
                        <h3>Detailed Department Statistics</h3>
                    </div>
                    <div className="card-body">
                        <div className="table-container">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Department</th>
                                        <th>Total Employees</th>
                                        <th>Present Today</th>
                                        <th>Attendance Rate</th>
                                        <th>Total Leaves</th>
                                        <th>Leave Utilization</th>
                                        <th>Avg. Work Hours</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredStats.map((dept) => (
                                        <tr key={dept.department}>
                                            <td className="dept-name">{dept.department}</td>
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
                                            <td>{dept.totalLeaves}</td>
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
                    </div>
                </div>
            ) : (
                <div className="empty-state">
                    <p>No department statistics available for the selected criteria</p>
                </div>
            )}
        </div>
    );
};

export default DepartmentAnalyticsPage;
