// src/types/leaves.types.ts

export type LeaveType = 'sick' | 'casual' | 'annual' | 'unpaid';
export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected';

export interface LeaveBalance {
    type: LeaveType;
    total: number;
    used: number;
    remaining: number;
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