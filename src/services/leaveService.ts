// src/services/leaveService.ts
import { LeaveRequest, LeaveBalance, LeaveType } from '../types/leaves.types';
import axios from "axios";

// const MOCK_BALANCES: LeaveBalance[] = [
//     { type: 'Sick', total: 10, used: 2, remaining: 8 },
//     { type: 'Casual', total: 12, used: 5, remaining: 7 },
//     { type: 'Annual', total: 20, used: 10, remaining: 10 },
//     { type: 'Unpaid', total: 0, used: 0, remaining: 0 },
// ];

// const MOCK_LEAVES: LeaveRequest[] = [
//     {
//         id: '1',
//         employeeId: 'EMP001',
//         employeeName: 'John Doe',
//         type: 'Sick',
//         startDate: '2023-10-01',
//         endDate: '2023-10-03',
//         days: 3,
//         reason: 'Flu and fever',
//         status: 'Approved',
//         appliedDate: '2023-09-28',
//         approverName: 'Manager Smith',
//         approvedDate: '2023-09-29',
//     },
//     {
//         id: '2',
//         employeeId: 'EMP001',
//         employeeName: 'John Doe',
//         type: 'Casual',
//         startDate: '2023-11-15',
//         endDate: '2023-11-16',
//         days: 2,
//         reason: 'Family function',
//         status: 'Pending',
//         appliedDate: '2023-11-01',
//     },
// ];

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

// export const leaveService = {
//     getBalances: (): Promise<LeaveBalance[]> => {
//         return Promise.resolve(MOCK_BALANCES);
//     },

//     getMyLeaves: (): Promise<LeaveRequest[]> => {
//         return Promise.resolve(MOCK_LEAVES);
//     },

//     getPendingApprovals: (): Promise<LeaveRequest[]> => {
//         return Promise.resolve(MOCK_LEAVES.filter(l => l.status === 'Pending'));
//     },

//     // ✅ FIX: Use proper type instead of 'any'
//     applyLeave: (data: ApplyLeaveData): Promise<UpdateStatusResponse> => {
//         console.log('Submitting:', data);
//         // Validate data
//         if (!data.type || !data.startDate || !data.endDate || !data.reason) {
//             return Promise.resolve({ success: false, message: 'Missing required fields' });
//         }
//         return Promise.resolve({ success: true });
//     },

//     // ✅ FIX: Use proper types for status parameter
//     updateStatus: (
//         id: string,
//         status: LeaveStatus,
//         reason?: string
//     ): Promise<UpdateStatusResponse> => {
//         console.log(`Updating ${id} to ${status}`, reason);
//         return Promise.resolve({ success: true });
//     },

//     getLeaveById: (id: string): Promise<LeaveRequest | undefined> => {
//         return Promise.resolve(MOCK_LEAVES.find(l => l.id === id));
//     },
// };

// src/services/leaveService.ts
const API_BASE = import.meta.env.VITE_API_BASE_URL;
const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem("token")}` });

export const leaveService = {
    getBalance: async (): Promise<LeaveBalance[]> => {
        try {
            const res = await axios.get(`${API_BASE}/leaves/balance`, { headers: authHeader() });
            return res.data;
        } catch (error) {
            console.error('Failed to fetch leave balance:', error);
            throw error;
        }
    },

    getMyLeaves: async (status?: string): Promise<LeaveRequest[]> => {
        try {
            const res = await axios.get(`${API_BASE}/leaves/me`, {
                headers: authHeader(),
                params: { status },
            });
            return res.data;
        } catch (error) {
            console.error('Failed to fetch my leaves:', error);
            throw error;
        }
    },

    apply: async (data: {
        type: LeaveType;
        startDate: string;
        endDate: string;
        reason: string;
    }): Promise<LeaveRequest> => {
        try {
            const res = await axios.post(`${API_BASE}/leaves`, data, { headers: authHeader() });
            return res.data;
        } catch (error) {
            console.error('Failed to apply for leave:', error);
            throw error;
        }
    },

    getPending: async (): Promise<LeaveRequest[]> => {
        try {
            const res = await axios.get(`${API_BASE}/leaves/pending`, { headers: authHeader() });
            return res.data;
        } catch (error) {
            console.error('Failed to fetch pending leaves:', error);
            throw error;
        }
    },

    getHistory: async (): Promise<LeaveRequest[]> => {
        try {
            const res = await axios.get(`${API_BASE}/leaves/history`, { headers: authHeader() });
            return res.data;
        } catch (error) {
            console.error('Failed to fetch leave history:', error);
            throw error;
        }
    },

    getDetails: async (id: string): Promise<LeaveRequest> => {
        try {
            const res = await axios.get(`${API_BASE}/leaves/${id}`, { headers: authHeader() });
            return res.data;
        } catch (error) {
            console.error(`Failed to fetch leave details for ${id}:`, error);
            throw error;
        }
    },

    approve: async (id: string): Promise<LeaveRequest> => {
        try {
            const res = await axios.post(`${API_BASE}/leaves/${id}/approve`, null, {
                headers: authHeader(),
            });
            return res.data;
        } catch (error) {
            console.error(`Failed to approve leave ${id}:`, error);
            throw error;
        }
    },

    reject: async (id: string, rejectionReason: string): Promise<LeaveRequest> => {
        try {
            const res = await axios.post(
                `${API_BASE}/leaves/${id}/reject`,
                { rejectionReason },
                { headers: authHeader() }
            );
            return res.data;
        } catch (error) {
            console.error(`Failed to reject leave ${id}:`, error);
            throw error;
        }
    },

    // ✅ NEW: Helper method to update status (wraps approve/reject)
    updateStatus: async (
        id: string,
        status: 'Approved' | 'Rejected',
        rejectionReason?: string
    ): Promise<LeaveRequest> => {
        if (status === 'Approved') {
            return leaveService.approve(id);
        } else if (status === 'Rejected') {
            if (!rejectionReason) {
                throw new Error('Rejection reason is required');
            }
            return leaveService.reject(id, rejectionReason);
        } else {
            throw new Error(`Invalid status: ${status}`);
        }
    },

    cancel: async (id: string) => {
        try {
            const res = await axios.post(`${API_BASE}/leaves/${id}/cancel`, null, {
                headers: authHeader(),
            });
            return res.data;
        } catch (error) {
            console.error(`Failed to cancel leave ${id}:`, error);
            throw error;
        }
    },
};