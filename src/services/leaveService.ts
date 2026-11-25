// src/services/leaveService.ts
import axios from "axios";
import type { LeaveRequest, LeaveBalance, LeaveType, LeaveTypeOption } from '../types/leaves.types';

const API_BASE = import.meta.env.VITE_API_BASE_URL;
import { tokenStore } from './tokenStore';
const authHeader = () => ({ Authorization: `Bearer ${tokenStore.get()}` });

// ✅ Helper function to create error with cause
const createError = (message: string, originalError: unknown): Error => {
    const error = new Error(message);
    if (originalError instanceof Error) {
        Object.assign(error, { cause: originalError });
    } else {
        Object.assign(error, { cause: new Error(String(originalError)) });
    }
    return error;
};

// ✅ Helper to extract error message from axios error
const getErrorMessage = (error: unknown): string => {
    if (axios.isAxiosError(error)) {
        return (
            error.response?.data?.detail ||     // ✅ FastAPI's standard error field
            error.response?.data?.message ||
            error.response?.data?.error ||
            error.message ||
            'Unknown error occurred'
        );
    }
    if (error instanceof Error) {
        return error.message;
    }
    return String(error);
};

export interface LeaveCalendarEntry {
    id: number; employeeId: string; employeeName: string; type: string;
    startDate: string; endDate: string; days: number; status: string;
}

export const leaveService = {
    getCalendar: async (startDate: string, endDate: string): Promise<LeaveCalendarEntry[]> => {
        const res = await axios.get(`${API_BASE}/leaves/calendar`, { headers: authHeader(), params: { startDate, endDate } });
        return res.data;
    },
    getTypes: async (): Promise<LeaveTypeOption[]> => {
        const res = await axios.get(`${API_BASE}/leaves/types`, { headers: authHeader() });
        return res.data;
    },
    getBalance: async (): Promise<LeaveBalance[]> => {
        try {
            const res = await axios.get(`${API_BASE}/leaves/balance`, {
                headers: authHeader(),
            });
            return res.data;
        } catch (error) {
            const message = getErrorMessage(error);
            console.error('Failed to fetch leave balance:', message, error);
            throw createError(`Failed to fetch leave balance: ${message}`, error);
        }
    },
    encash: async (type: string, days: number): Promise<{ type: string; days: number; encashed: number; status: string }> => {
        const res = await axios.post(`${API_BASE}/leaves/encash`, { type, days }, { headers: authHeader() });
        return res.data;
    },

    getMyLeaves: async (status?: string): Promise<LeaveRequest[]> => {
        try {
            const res = await axios.get(`${API_BASE}/leaves/me`, {
                headers: authHeader(),
                params: { status },
            });
            return res.data;
        } catch (error) {
            const message = getErrorMessage(error);
            console.error('Failed to fetch my leaves:', message, error);
            throw createError(`Failed to fetch my leaves: ${message}`, error);
        }
    },

    apply: async (data: {
        type: LeaveType;
        startDate: string;
        endDate: string;
        reason: string;
        duration?: 'full_day' | 'half_day';
        halfDayDate?: string;
        halfDayPeriod?: 'first_half' | 'second_half';
    }): Promise<LeaveRequest> => {
        try {
            // ✅ Validate data before sending
            if (!data.type || !data.startDate || !data.endDate || !data.reason) {
                throw new Error('Missing required fields: type, startDate, endDate, reason');
            }

            const res = await axios.post(`${API_BASE}/leaves`, data, {
                headers: authHeader(),
            });
            return res.data;
        } catch (error) {
            const message = getErrorMessage(error);
            console.error('Failed to apply for leave:', message, error);
            throw createError(`Failed to apply for leave: ${message}`, error);
        }
    },

    getPending: async (): Promise<LeaveRequest[]> => {
        try {
            const res = await axios.get(`${API_BASE}/leaves/pending`, {
                headers: authHeader(),
            });
            return res.data;
        } catch (error) {
            const message = getErrorMessage(error);
            console.error('Failed to fetch pending leaves:', message, error);
            throw createError(`Failed to fetch pending leaves: ${message}`, error);
        }
    },

    getHistory: async (): Promise<LeaveRequest[]> => {
        try {
            const res = await axios.get(`${API_BASE}/leaves/history`, {
                headers: authHeader(),
            });
            return res.data;
        } catch (error) {
            const message = getErrorMessage(error);
            console.error('Failed to fetch leave history:', message, error);
            throw createError(`Failed to fetch leave history: ${message}`, error);
        }
    },

    // ✅ IMPROVED: Better error handling with cause
    getDetails: async (id: string): Promise<LeaveRequest> => {
        try {
            // Validate ID format before making request
            if (!id || id.trim() === '') {
                throw new Error('Invalid leave ID: ID cannot be empty');
            }

            const res = await axios.get(`${API_BASE}/leaves/${id}`, {
                headers: authHeader(),
            });
            return res.data;
        } catch (error) {
            if (axios.isAxiosError(error)) {
                if (error.response?.status === 404) {
                    const notFoundError = new Error(
                        `Leave request with ID "${id}" not found`
                    );
                    Object.assign(notFoundError, { cause: error });
                    throw notFoundError;
                } else if (error.response?.status === 422) {
                    const invalidError = new Error(
                        `Invalid leave ID format: "${id}"`
                    );
                    Object.assign(invalidError, { cause: error });
                    throw invalidError;
                } else if (error.response?.status === 401) {
                    const authError = new Error(
                        'Authentication failed. Please log in again.'
                    );
                    Object.assign(authError, { cause: error });
                    throw authError;
                } else if (error.response?.status === 403) {
                    const forbiddenError = new Error(
                        'You do not have permission to view this leave request'
                    );
                    Object.assign(forbiddenError, { cause: error });
                    throw forbiddenError;
                }
            }

            const message = getErrorMessage(error);
            console.error(`Failed to fetch leave details for ${id}:`, message, error);
            throw createError(
                `Failed to fetch leave details for ID "${id}": ${message}`,
                error
            );
        }
    },

    approve: async (id: string): Promise<LeaveRequest> => {
        try {
            if (!id || id.trim() === '') {
                throw new Error('Invalid leave ID: ID cannot be empty');
            }

            const res = await axios.post(`${API_BASE}/leaves/${id}/approve`, null, {
                headers: authHeader(),
            });
            return res.data;
        } catch (error) {
            const message = getErrorMessage(error);
            console.error(`Failed to approve leave ${id}:`, message, error);
            throw createError(`Failed to approve leave ${id}: ${message}`, error);
        }
    },

    reject: async (id: string, rejectionReason: string): Promise<LeaveRequest> => {
        try {
            if (!id || id.trim() === '') {
                throw new Error('Invalid leave ID: ID cannot be empty');
            }
            if (!rejectionReason || rejectionReason.trim() === '') {
                throw new Error('Rejection reason is required and cannot be empty');
            }

            const res = await axios.post(
                `${API_BASE}/leaves/${id}/reject`,
                { rejectionReason },
                { headers: authHeader() }
            );
            return res.data;
        } catch (error) {
            const message = getErrorMessage(error);
            console.error(`Failed to reject leave ${id}:`, message, error);
            throw createError(`Failed to reject leave ${id}: ${message}`, error);
        }
    },

    // ✅ Helper method to update status (wraps approve/reject)
    updateStatus: async (
        id: string,
        status: 'Approved' | 'Rejected',
        rejectionReason?: string
    ): Promise<LeaveRequest> => {
        try {
            if (!id || id.trim() === '') {
                throw new Error('Invalid leave ID: ID cannot be empty');
            }

            if (status === 'Approved') {
                return await leaveService.approve(id);
            } else if (status === 'Rejected') {
                if (!rejectionReason || rejectionReason.trim() === '') {
                    throw new Error(
                        'Rejection reason is required when rejecting a leave request'
                    );
                }
                return await leaveService.reject(id, rejectionReason);
            } else {
                throw new Error(`Invalid leave status: "${status}". Must be "Approved" or "Rejected"`);
            }
        } catch (error) {
            const message = getErrorMessage(error);
            console.error(`Failed to update leave ${id} status to ${status}:`, message, error);
            throw createError(
                `Failed to update leave status: ${message}`,
                error
            );
        }
    },

    cancel: async (id: string): Promise<{ success: boolean; message?: string }> => {
        try {
            if (!id || id.trim() === '') {
                throw new Error('Invalid leave ID: ID cannot be empty');
            }

            const res = await axios.post(`${API_BASE}/leaves/${id}/cancel`, null, {
                headers: authHeader(),
            });
            return res.data;
        } catch (error) {
            const message = getErrorMessage(error);
            console.error(`Failed to cancel leave ${id}:`, message, error);
            throw createError(`Failed to cancel leave ${id}: ${message}`, error);
        }
    },
};
