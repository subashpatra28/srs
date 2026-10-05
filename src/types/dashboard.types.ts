// src/types/dashboard.types.ts

export type AttendanceStatus = "present" | "absent" | "late" | "half-day" | "on-leave" | "holiday" | "weekend";
export type LeaveType = "sick" | "casual" | "annual" | "unpaid";

export type LeaveApplicationStatus = "pending" | "approved" | "rejected";

export interface DashboardUser {
    id: number;
    name: string;
    role: string;
    avatar: string;
}

export interface TodayAttendance {
    status: AttendanceStatus;
    checkInTime: string | null;
    checkOutTime: string | null;
    workingHours: string | null;
}

export interface MonthAttendanceSummary {
    present: number;
    absent: number;
    halfDay: number;
    onLeave: number;
    totalWorkingDays: number;
}

export interface LeaveBalance {
    type: LeaveType;
    label: string;
    used: number;
    total: number;
    color: string;
}

export interface LeaveApplication {
    id: string;
    leaveType: LeaveType;
    fromDate: string;
    toDate: string;
    days: number;
    reason: string;
    status: LeaveApplicationStatus;
    appliedOn: string;
}

export interface AttendanceRecord {
    id: string;
    date: string;
    day: string;
    status: AttendanceStatus;
    checkIn: string | null;
    checkOut: string | null;
    workingHours: string | null;
}

export interface UpcomingLeave {
    id: string;
    leaveType: LeaveType;
    fromDate: string;
    toDate: string;
    days: number;
}

export interface DashboardData {
    user: DashboardUser;
    todayAttendance: TodayAttendance;
    monthSummary: MonthAttendanceSummary;
    leaveBalances: LeaveBalance[];
    pendingLeaves: LeaveApplication[];
    recentAttendance: AttendanceRecord[];
    upcomingLeaves: UpcomingLeave[];
}