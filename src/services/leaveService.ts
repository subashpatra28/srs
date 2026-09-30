// src/services/leaveService.ts
import { LeaveRequest, LeaveBalance, LeaveType, LeaveStatus } from '../types/leaves.types';

const MOCK_BALANCES: LeaveBalance[] = [
    { type: 'Sick', total: 10, used: 2, remaining: 8 },
    { type: 'Casual', total: 12, used: 5, remaining: 7 },
    { type: 'Annual', total: 20, used: 10, remaining: 10 },
    { type: 'Unpaid', total: 0, used: 0, remaining: 0 },
];

const MOCK_LEAVES: LeaveRequest[] = [
    {
        id: '1',
        employeeId: 'EMP001',
        employeeName: 'John Doe',
        type: 'Sick',
        startDate: '2023-10-01',
        endDate: '2023-10-03',
        days: 3,
        reason: 'Flu and fever',
        status: 'Approved',
        appliedDate: '2023-09-28',
        approverName: 'Manager Smith',
        approvedDate: '2023-09-29',
    },
    {
        id: '2',
        employeeId: 'EMP001',
        employeeName: 'John Doe',
        type: 'Casual',
        startDate: '2023-11-15',
        endDate: '2023-11-16',
        days: 2,
        reason: 'Family function',
        status: 'Pending',
        appliedDate: '2023-11-01',
    },
];

// ✅ FIX: Create proper type for applyLeave data
export interface ApplyLeaveData {
    type: LeaveType;
    startDate: string;
    endDate: string;
    days: number;
    reason: string;
}

// ✅ FIX: Create proper type for updateStatus response
export interface UpdateStatusResponse {
    success: boolean;
    message?: string;
}

export const leaveService = {
    getBalances: (): Promise<LeaveBalance[]> => {
        return Promise.resolve(MOCK_BALANCES);
    },

    getMyLeaves: (): Promise<LeaveRequest[]> => {
        return Promise.resolve(MOCK_LEAVES);
    },

    getPendingApprovals: (): Promise<LeaveRequest[]> => {
        return Promise.resolve(MOCK_LEAVES.filter(l => l.status === 'Pending'));
    },

    // ✅ FIX: Use proper type instead of 'any'
    applyLeave: (data: ApplyLeaveData): Promise<UpdateStatusResponse> => {
        console.log('Submitting:', data);
        // Validate data
        if (!data.type || !data.startDate || !data.endDate || !data.reason) {
            return Promise.resolve({ success: false, message: 'Missing required fields' });
        }
        return Promise.resolve({ success: true });
    },

    // ✅ FIX: Use proper types for status parameter
    updateStatus: (
        id: string,
        status: LeaveStatus,
        reason?: string
    ): Promise<UpdateStatusResponse> => {
        console.log(`Updating ${id} to ${status}`, reason);
        return Promise.resolve({ success: true });
    },

    getLeaveById: (id: string): Promise<LeaveRequest | undefined> => {
        return Promise.resolve(MOCK_LEAVES.find(l => l.id === id));
    },
};