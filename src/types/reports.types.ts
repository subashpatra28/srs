// src/types/reports.types.ts

export type ReportType = 'attendance' | 'leave' | 'employee' | 'department' | 'payroll';
export type TimeRange = 'today' | 'week' | 'month' | 'quarter' | 'year' | 'custom';

export interface AttendanceSummary {
    totalEmployees: number;
    presentToday: number;
    absentToday: number;
    lateToday: number;
    attendanceRate: number;
    onLeave: number;
}

export interface MonthlyOverview {
    totalWorkingDays: number;
    averageAttendance: number;
    totalLeaves: number;
    totalLateArrivals: number;
    totalEarlyDepartures: number;
    overtimeHours: number;
}

export interface DepartmentStats {
    department: string;
    totalEmployees: number;
    presentToday: number;
    attendanceRate: number;
    totalLeaves: number;
    leaveUtilization: number;
    averageWorkHours: number;
}

export interface LeaveReport {
    totalRequests: number;
    pendingRequests: number;
    approvedRequests: number;
    rejectedRequests: number;
    totalLeaveDays: number;
    byType: {
        sick: number;
        casual: number;
        annual: number;
        unpaid: number;
    };
}

export interface EmployeeReport {
    employeeId: string;
    employeeName: string;
    department: string;
    totalWorkingDays: number;
    presentDays: number;
    absentDays: number;
    lateDays: number;
    leaveDays: number;
    attendanceRate: number;
}

export interface ReportFilters {
    type: ReportType;
    timeRange: TimeRange;
    startDate?: string;
    endDate?: string;
    department?: string;
    employeeId?: string;
}

export interface ChartData {
    label: string;
    value: number;
    color?: string;
}

export interface DepartmentComparison {
    department: string;
    attendanceRate: number;
    leaveUtilization: number;
    productivity: number;
}
