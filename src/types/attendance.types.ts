export type AttendanceStatus = 'present' | 'absent' | 'late' | 'half-day' | 'on-leave' | 'holiday' | 'weekend';

export interface AttendanceRecord {
    id: string;
    employeeId: string;
    employeeName?: string;
    date: string;
    day?: string;
    checkIn: string | null;
    checkOut: string | null;
    workingHours: string | null;
    status: AttendanceStatus;
    remarks: string;
}

export interface AttendanceFilter {
    fromDate: string;
    toDate: string;
    employeeId?: string;
    departmentId?: string;
    status?: AttendanceStatus;
}

export interface AttendanceSummary {
    totalDays: number;
    presentDays: number;
    absentDays: number;
    lateDays: number;
    halfDays: number;
    leaveDays: number;
    averageHours: string;
}

export interface ReportData {
    summary: AttendanceSummary;
    chartData: Array<{ name: string; value: number; color: string }>;
    records: AttendanceRecord[];
}