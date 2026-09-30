// src/services/reportsService.ts
import {
    AttendanceSummary,
    MonthlyOverview,
    DepartmentStats,
    LeaveReport,
    EmployeeReport,
    ReportFilters,
    ChartData,
    DepartmentComparison,
    ReportType,
    TimeRange,
} from '../types/reports.types';

export const reportsService = {
    getAttendanceSummary: (): Promise<AttendanceSummary> => {
        return Promise.resolve({
            totalEmployees: 150,
            presentToday: 132,
            absentToday: 12,
            lateToday: 6,
            attendanceRate: 88,
            onLeave: 8,
        });
    },

    getMonthlyOverview: (): Promise<MonthlyOverview> => {
        return Promise.resolve({
            totalWorkingDays: 22,
            averageAttendance: 87.5,
            totalLeaves: 45,
            totalLateArrivals: 28,
            totalEarlyDepartures: 15,
            overtimeHours: 120,
        });
    },

    getDepartmentStats: (): Promise<DepartmentStats[]> => {
        return Promise.resolve([
            { department: 'Engineering', totalEmployees: 45, presentToday: 42, attendanceRate: 93.3, totalLeaves: 12, leaveUtilization: 28.5, averageWorkHours: 8.2 },
            { department: 'HR', totalEmployees: 15, presentToday: 14, attendanceRate: 93.3, totalLeaves: 5, leaveUtilization: 35.2, averageWorkHours: 8.0 },
            { department: 'Finance', totalEmployees: 20, presentToday: 18, attendanceRate: 90.0, totalLeaves: 8, leaveUtilization: 32.1, averageWorkHours: 8.1 },
            { department: 'Marketing', totalEmployees: 25, presentToday: 22, attendanceRate: 88.0, totalLeaves: 10, leaveUtilization: 30.5, averageWorkHours: 7.9 },
            { department: 'Sales', totalEmployees: 30, presentToday: 25, attendanceRate: 83.3, totalLeaves: 15, leaveUtilization: 42.3, averageWorkHours: 8.5 },
            { department: 'IT', totalEmployees: 15, presentToday: 11, attendanceRate: 73.3, totalLeaves: 5, leaveUtilization: 25.0, averageWorkHours: 8.3 },
        ]);
    },

    getLeaveReport: (): Promise<LeaveReport> => {
        return Promise.resolve({
            totalRequests: 85,
            pendingRequests: 12,
            approvedRequests: 68,
            rejectedRequests: 5,
            totalLeaveDays: 245,
            byType: {
                sick: 35,
                casual: 28,
                annual: 18,
                unpaid: 4,
            },
        });
    },

    getEmployeeReport: (department?: string): Promise<EmployeeReport[]> => {
        const mockEmployees: EmployeeReport[] = [
            { employeeId: 'EMP001', employeeName: 'John Doe', department: 'Engineering', totalWorkingDays: 22, presentDays: 20, absentDays: 2, lateDays: 1, leaveDays: 3, attendanceRate: 90.9 },
            { employeeId: 'EMP002', employeeName: 'Jane Smith', department: 'HR', totalWorkingDays: 22, presentDays: 22, absentDays: 0, lateDays: 0, leaveDays: 2, attendanceRate: 100 },
            { employeeId: 'EMP003', employeeName: 'Mike Wilson', department: 'Engineering', totalWorkingDays: 22, presentDays: 18, absentDays: 4, lateDays: 3, leaveDays: 5, attendanceRate: 81.8 },
            { employeeId: 'EMP004', employeeName: 'Sarah Johnson', department: 'Finance', totalWorkingDays: 22, presentDays: 21, absentDays: 1, lateDays: 0, leaveDays: 1, attendanceRate: 95.5 },
            { employeeId: 'EMP005', employeeName: 'David Brown', department: 'Sales', totalWorkingDays: 22, presentDays: 19, absentDays: 3, lateDays: 2, leaveDays: 4, attendanceRate: 86.4 },
        ];

        if (department) {
            return Promise.resolve(mockEmployees.filter(e => e.department === department));
        }
        return Promise.resolve(mockEmployees);
    },

    getAttendanceChart: (timeRange: TimeRange): Promise<ChartData[]> => {
        const data: Record<TimeRange, ChartData[]> = {
            today: [
                { label: 'Present', value: 132, color: '#10b981' },
                { label: 'Absent', value: 12, color: '#ef4444' },
                { label: 'Late', value: 6, color: '#f59e0b' },
                { label: 'On Leave', value: 8, color: '#3b82f6' },
            ],
            week: [
                { label: 'Mon', value: 145, color: '#6366f1' },
                { label: 'Tue', value: 148, color: '#6366f1' },
                { label: 'Wed', value: 142, color: '#6366f1' },
                { label: 'Thu', value: 150, color: '#6366f1' },
                { label: 'Fri', value: 132, color: '#6366f1' },
            ],
            month: [
                { label: 'Week 1', value: 88, color: '#6366f1' },
                { label: 'Week 2', value: 92, color: '#6366f1' },
                { label: 'Week 3', value: 85, color: '#6366f1' },
                { label: 'Week 4', value: 87, color: '#6366f1' },
            ],
            quarter: [
                { label: 'Q1', value: 89, color: '#6366f1' },
                { label: 'Q2', value: 91, color: '#6366f1' },
                { label: 'Q3', value: 87, color: '#6366f1' },
                { label: 'Q4', value: 90, color: '#6366f1' },
            ],
            year: [
                { label: '2020', value: 85, color: '#6366f1' },
                { label: '2021', value: 87, color: '#6366f1' },
                { label: '2022', value: 89, color: '#6366f1' },
                { label: '2023', value: 88, color: '#6366f1' },
            ],
            custom: [],
        };
        return Promise.resolve(data[timeRange] || []);
    },

    getLeaveChart: (timeRange: TimeRange): Promise<ChartData[]> => {
        const data: Record<TimeRange, ChartData[]> = {
            today: [
                { label: 'Sick', value: 3, color: '#ef4444' },
                { label: 'Casual', value: 2, color: '#f59e0b' },
                { label: 'Annual', value: 1, color: '#10b981' },
                { label: 'Unpaid', value: 0, color: '#6b7280' },
            ],
            week: [
                { label: 'Sick', value: 8, color: '#ef4444' },
                { label: 'Casual', value: 6, color: '#f59e0b' },
                { label: 'Annual', value: 4, color: '#10b981' },
                { label: 'Unpaid', value: 1, color: '#6b7280' },
            ],
            month: [
                { label: 'Sick', value: 35, color: '#ef4444' },
                { label: 'Casual', value: 28, color: '#f59e0b' },
                { label: 'Annual', value: 18, color: '#10b981' },
                { label: 'Unpaid', value: 4, color: '#6b7280' },
            ],
            quarter: [
                { label: 'Sick', value: 95, color: '#ef4444' },
                { label: 'Casual', value: 72, color: '#f59e0b' },
                { label: 'Annual', value: 48, color: '#10b981' },
                { label: 'Unpaid', value: 12, color: '#6b7280' },
            ],
            year: [
                { label: 'Sick', value: 350, color: '#ef4444' },
                { label: 'Casual', value: 280, color: '#f59e0b' },
                { label: 'Annual', value: 180, color: '#10b981' },
                { label: 'Unpaid', value: 45, color: '#6b7280' },
            ],
            custom: [],
        };
        return Promise.resolve(data[timeRange] || []);
    },

    getDepartmentComparison: (): Promise<DepartmentComparison[]> => {
        return Promise.resolve([
            { department: 'Engineering', attendanceRate: 93.3, leaveUtilization: 28.5, productivity: 92 },
            { department: 'HR', attendanceRate: 93.3, leaveUtilization: 35.2, productivity: 88 },
            { department: 'Finance', attendanceRate: 90.0, leaveUtilization: 32.1, productivity: 90 },
            { department: 'Marketing', attendanceRate: 88.0, leaveUtilization: 30.5, productivity: 85 },
            { department: 'Sales', attendanceRate: 83.3, leaveUtilization: 42.3, productivity: 89 },
            { department: 'IT', attendanceRate: 73.3, leaveUtilization: 25.0, productivity: 91 },
        ]);
    },

    exportReport: (type: ReportType, filters: ReportFilters): Promise<{ success: boolean; url?: string }> => {
        console.log('Exporting report:', type, filters);
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve({ success: true, url: '/downloads/report.pdf' });
            }, 1000);
        });
    },

    getDepartments: (): Promise<string[]> => {
        return Promise.resolve(['Engineering', 'HR', 'Finance', 'Marketing', 'Sales', 'IT', 'Operations']);
    },
};