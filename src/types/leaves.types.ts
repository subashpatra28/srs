// src/types/leaves.types.ts

export type LeaveType = string;
export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected';
export type LeaveDuration = 'full_day' | 'half_day';

export interface LeaveBalance {
    type: LeaveType;
    total: number;
    used: number;
    remaining: number;
    carriedForward?: number;
    encashed?: number;
}

export interface LeaveRequest {
    id: string;
    employeeId: string;
    employeeName: string;
    type: LeaveType;
    startDate: string;
    endDate: string;
    days: number;
    reason: string;
    status: LeaveStatus;
    appliedDate: string;
    approverName?: string;
    rejectionReason?: string;
    approvedDate?: string;
}

export interface LeaveTypeOption {
    code: string;
    label: string;
    color: string;
    defaultAllocation: number;
    isActive: boolean;
}
