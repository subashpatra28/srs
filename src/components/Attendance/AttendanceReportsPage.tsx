import React, { useEffect, useState } from 'react';
import { attendanceService } from '../../services/attendanceService';
import type { AttendanceFilter as AttendanceFilterType, ReportData } from '../../types/attendance.types';
import AttendanceFilter from './components/AttendanceFilter';
import AttendanceTable from './components/AttendanceTable';
import './AttendanceReportsPage.css';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

const SimplePieChart: React.FC<{ data: Array<{ name: string; value: number; color: string }> }> = ({ data }) => {
    return (
        <div className="pie-chart-container">
            <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                    <Pie
                        data={data}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                        label={({ name, value }) => `${name}: ${value}`}
                    >
                        {data.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                </PieChart>
            </ResponsiveContainer>
        </div>
    );
};

const AttendanceReportsPage: React.FC = () => {
    const [loading, setLoading] = useState(true);
    const [reportData, setReportData] = useState<ReportData | null>(null);
    const [filters, setFilters] = useState<AttendanceFilterType>({
        fromDate: new Date(new Date().setDate(1)).toISOString().split('T')[0],
        toDate: new Date().toISOString().split('T')[0],
    });
    const [reportType, setReportType] = useState<'daily' | 'weekly' | 'monthly'>('monthly');

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            try {
                // ✅ FIXED: filters is now actually used in the API call
                const result = await attendanceService.getReportData(filters);
                setReportData(result);
            } catch (error) {
                console.error('Failed to fetch report data:', error);
            } finally {
                setLoading(false);
            }
        };

        loadData();
        // ✅ FIXED: Both dependencies are used
    }, [filters, reportType]);

    return (
        <div className="page attendance-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Attendance Reports</h1>
                    <p className="page-subtitle">Generate and analyze attendance reports</p>
                </div>
                <div className="report-actions">
                    <select
                        value={reportType}
                        onChange={(e) => setReportType(e.target.value as typeof reportType)}
                        className="report-type-select"
                    >
                        <option value="daily">Daily Report</option>
                        <option value="weekly">Weekly Report</option>
                        <option value="monthly">Monthly Report</option>
                    </select>
                    <button className="btn btn-primary">Generate PDF</button>
                </div>
            </div>

            <AttendanceFilter
                filters={filters}
                onFilterChange={setFilters}
                showDepartmentFilter={true}
            />

            {reportData && (
                <>
                    <div className="reports-grid">
                        <div className="report-card">
                            <h3 className="report-card-title">Attendance Summary</h3>
                            <SimplePieChart data={reportData.chartData} />
                        </div>

                        <div className="report-card">
                            <h3 className="report-card-title">Key Metrics</h3>
                            <div className="metrics-grid">
                                <div className="metric-item">
                                    <span className="metric-label">Total Days</span>
                                    <span className="metric-value">{reportData.summary.totalDays}</span>
                                </div>
                                <div className="metric-item">
                                    <span className="metric-label">Present</span>
                                    <span className="metric-value">{reportData.summary.presentDays}</span>
                                </div>
                                <div className="metric-item">
                                    <span className="metric-label">Absent</span>
                                    <span className="metric-value">{reportData.summary.absentDays}</span>
                                </div>
                                <div className="metric-item">
                                    <span className="metric-label">Avg Hours</span>
                                    <span className="metric-value">{reportData.summary.averageHours}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="page-content">
                        <h3 className="section-title">Detailed Records</h3>
                        <AttendanceTable data={reportData.records} view="my" loading={loading} />
                    </div>
                </>
            )}
        </div>
    );
};

export default AttendanceReportsPage;