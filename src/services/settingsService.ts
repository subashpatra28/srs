// // src/services/settingsService.ts
// import { SystemSettings, AuditLog, AuditLogFilters, TimezoneOption } from '../types/settings.types';

// const MOCK_SETTINGS: SystemSettings = {
//     workingHoursStart: '09:00',
//     workingHoursEnd: '18:00',
//     lateMarkThreshold: 15,
//     halfDayThreshold: 4,
//     annualLeaveAllocation: 20,
//     sickLeaveAllocation: 10,
//     casualLeaveAllocation: 12,
//     emailNotificationsEnabled: true,
//     timezone: 'Asia/Kolkata',
//     weekStartDay: 'Monday',
//     overtimeEnabled: true,
//     overtimeRate: 1.5,
// };

// const MOCK_AUDIT_LOGS: AuditLog[] = [
//     {
//         id: '1',
//         timestamp: '2024-01-20 09:30:00',
//         userId: 'EMP003',
//         userName: 'Admin User',
//         userRole: 'Admin',
//         action: 'UPDATE',
//         tableAffected: 'users',
//         details: { userId: 'EMP001', field: 'role', oldValue: 'Employee', newValue: 'Manager' },
//         ipAddress: '192.168.1.100',
//         userAgent: 'Mozilla/5.0',
//     },
//     {
//         id: '2',
//         timestamp: '2024-01-20 10:15:00',
//         userId: 'EMP003',
//         userName: 'Admin User',
//         userRole: 'Admin',
//         action: 'DELETE',
//         tableAffected: 'devices',
//         details: { deviceId: 'DEV005', reason: 'Device decommissioned' },
//         ipAddress: '192.168.1.100',
//         userAgent: 'Mozilla/5.0',
//     },
//     {
//         id: '3',
//         timestamp: '2024-01-20 11:00:00',
//         userId: 'EMP002',
//         userName: 'Jane Smith',
//         userRole: 'Manager',
//         action: 'APPROVE',
//         tableAffected: 'leave_requests',
//         details: { leaveId: 'LR001', employeeId: 'EMP001', days: 3 },
//         ipAddress: '192.168.1.101',
//         userAgent: 'Mozilla/5.0',
//     },
//     {
//         id: '4',
//         timestamp: '2024-01-20 12:30:00',
//         userId: 'EMP003',
//         userName: 'Admin User',
//         userRole: 'Admin',
//         action: 'EXPORT',
//         tableAffected: 'attendance',
//         details: { dateRange: '2024-01-01 to 2024-01-20', format: 'CSV' },
//         ipAddress: '192.168.1.100',
//         userAgent: 'Mozilla/5.0',
//     },
//     {
//         id: '5',
//         timestamp: '2024-01-20 14:00:00',
//         userId: 'EMP001',
//         userName: 'John Doe',
//         userRole: 'Employee',
//         action: 'LOGIN',
//         tableAffected: undefined,
//         details: { loginMethod: 'password' },
//         ipAddress: '192.168.1.102',
//         userAgent: 'Mozilla/5.0',
//     },
// ];

// const TIMEZONES: TimezoneOption[] = [
//     { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
//     { value: 'America/New_York', label: 'Eastern Time (US & Canada)' },
//     { value: 'America/Chicago', label: 'Central Time (US & Canada)' },
//     { value: 'America/Los_Angeles', label: 'Pacific Time (US & Canada)' },
//     { value: 'Europe/London', label: 'London (GMT)' },
//     { value: 'Europe/Paris', label: 'Paris (CET)' },
//     { value: 'Asia/Dubai', label: 'Dubai (GST)' },
//     { value: 'Asia/Kolkata', label: 'Mumbai, Kolkata, New Delhi (IST)' },
//     { value: 'Asia/Singapore', label: 'Singapore (SGT)' },
//     { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
//     { value: 'Australia/Sydney', label: 'Sydney (AEDT)' },
// ];

// const ACTION_TYPES: string[] = ['ALL', 'CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'EXPORT', 'APPROVE', 'REJECT'];

// export const settingsService = {
//     getSettings: (): Promise<SystemSettings> => {
//         return new Promise((resolve) => {
//             setTimeout(() => resolve(MOCK_SETTINGS), 500);
//         });
//     },

//     updateSettings: (settings: SystemSettings): Promise<{ success: boolean; message?: string }> => {
//         console.log('Updating settings:', settings);
//         return new Promise((resolve) => {
//             setTimeout(() => {
//                 resolve({ success: true, message: 'Settings updated successfully' });
//             }, 500);
//         });
//     },

//     getAuditLogs: (filters?: AuditLogFilters): Promise<{ logs: AuditLog[]; total: number }> => {
//         console.log('Fetching audit logs with filters:', filters);
//         let filteredLogs = MOCK_AUDIT_LOGS;

//         if (filters) {
//             if (filters.startDate && filters.endDate) {
//                 filteredLogs = filteredLogs.filter(
//                     (log) => log.timestamp >= filters.startDate! && log.timestamp <= filters.endDate!
//                 );
//             }
//             if (filters.userId) {
//                 filteredLogs = filteredLogs.filter((log) => log.userId === filters.userId);
//             }
//             if (filters.actionType && filters.actionType !== 'ALL') {
//                 filteredLogs = filteredLogs.filter((log) => log.action === filters.actionType);
//             }
//             if (filters.tableAffected) {
//                 filteredLogs = filteredLogs.filter((log) => log.tableAffected === filters.tableAffected);
//             }
//         }

//         return new Promise((resolve) => {
//             setTimeout(() => {
//                 resolve({ logs: filteredLogs, total: filteredLogs.length });
//             }, 500);
//         });
//     },

//     exportAuditLogs: (filters?: AuditLogFilters): Promise<{ success: boolean; url?: string }> => {
//         console.log('Exporting audit logs:', filters);
//         return new Promise((resolve) => {
//             setTimeout(() => {
//                 resolve({ success: true, url: '/downloads/audit-logs.csv' });
//             }, 1000);
//         });
//     },

//     getTimezones: (): Promise<TimezoneOption[]> => {
//         return Promise.resolve(TIMEZONES);
//     },

//     getActionTypes: (): Promise<string[]> => {
//         return Promise.resolve(ACTION_TYPES);
//     },

//     getUsers: (): Promise<{ id: string; name: string; role: string }[]> => {
//         return Promise.resolve([
//             { id: 'EMP001', name: 'John Doe', role: 'Employee' },
//             { id: 'EMP002', name: 'Jane Smith', role: 'Manager' },
//             { id: 'EMP003', name: 'Admin User', role: 'Admin' },
//         ]);
//     },
// };
// src/services/settingsService.ts
// src/services/settingsService.ts
import axios from "axios";
import type { SystemSettings, AuditLog, AuditLogFilters, TimezoneOption } from "../types/settings.types";

const API_BASE = import.meta.env.VITE_API_BASE_URL;
const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem("token")}` });

export const settingsService = {
    // ✅ Get system settings
    getSystemSettings: async (): Promise<SystemSettings> => {
        try {
            const res = await axios.get(`${API_BASE}/settings/system`, {
                headers: authHeader(),
            });
            return res.data;
        } catch (error) {
            console.error('Failed to fetch system settings:', error);
            throw error;
        }
    },

    // ✅ Alias for backward compatibility
    getSettings: async (): Promise<SystemSettings> => {
        return settingsService.getSystemSettings();
    },

    // ✅ Update system settings
    updateSystemSettings: async (data: SystemSettings): Promise<{ success: boolean; message?: string }> => {
        try {
            const res = await axios.put(`${API_BASE}/settings/system`, data, {
                headers: authHeader(),
            });
            return {
                success: true,
                message: 'Settings updated successfully',
                ...res.data,
            };
        } catch (error) {
            console.error('Failed to update system settings:', error);
            const errorMessage = error instanceof Error ? error.message : 'Failed to update settings';
            return {
                success: false,
                message: errorMessage,
            };
        }
    },

    // ✅ Alias for backward compatibility
    updateSettings: async (data: SystemSettings): Promise<{ success: boolean; message?: string }> => {
        return settingsService.updateSystemSettings(data);
    },

    // ✅ Get audit logs
    getAuditLogs: async (
        filters?: AuditLogFilters
    ): Promise<{ logs: AuditLog[]; total: number }> => {
        try {
            const res = await axios.get(`${API_BASE}/settings/audit-logs`, {
                headers: authHeader(),
                params: filters,
            });
            return res.data;
        } catch (error) {
            console.error('Failed to fetch audit logs:', error);
            throw error;
        }
    },

    // ✅ Get action types for audit logs
    getActionTypes: async (): Promise<string[]> => {
        try {
            const res = await axios.get(`${API_BASE}/settings/audit-logs/actions`, {
                headers: authHeader(),
            });
            return res.data;
        } catch (error) {
            console.error('Failed to fetch action types:', error);
            // Return default action types as fallback
            return ['ALL', 'CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'EXPORT', 'APPROVE', 'REJECT'];
        }
    },

    // ✅ Get list of users for audit log filters
    getUsers: async (): Promise<{ id: string; name: string; role?: string }[]> => {
        try {
            const res = await axios.get(`${API_BASE}/settings/audit-logs/users`, {
                headers: authHeader(),
            });
            return res.data;
        } catch (error) {
            console.error('Failed to fetch users:', error);
            // Return empty array on error
            return [];
        }
    },

    // ✅ Export audit logs
    exportAuditLogs: async (
        filters?: AuditLogFilters,
        format: "csv" | "pdf" = "csv"
    ): Promise<{ success: boolean; message?: string }> => {
        try {
            const response = await axios.get(`${API_BASE}/settings/audit-logs/export`, {
                headers: authHeader(),
                params: {
                    ...filters,
                    format,
                },
                responseType: format === 'pdf' ? 'blob' : 'json',
            });

            if (format === 'csv' || format === 'pdf') {
                // Handle blob response (file download)
                const url = window.URL.createObjectURL(new Blob([response.data]));
                const link = document.createElement('a');
                link.href = url;
                link.setAttribute(
                    'download',
                    `audit-logs-${new Date().toISOString().split('T')[0]}.${format}`
                );
                document.body.appendChild(link);
                link.click();
                link.parentNode?.removeChild(link);
                window.URL.revokeObjectURL(url);

                return { success: true };
            }

            return response.data;
        } catch (error) {
            console.error('Failed to export audit logs:', error);
            const errorMessage = error instanceof Error ? error.message : 'Failed to export audit logs';
            return { success: false, message: errorMessage };
        }
    },

    // ✅ Get timezones
    getTimezones: async (): Promise<TimezoneOption[]> => {
        try {
            const res = await axios.get(`${API_BASE}/settings/timezones`, {
                headers: authHeader(),
            });
            return res.data;
        } catch (error) {
            console.error('Failed to fetch timezones:', error);
            // Return default timezones as fallback
            return [
                { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
                { value: 'America/New_York', label: 'Eastern Time (US & Canada)' },
                { value: 'America/Chicago', label: 'Central Time (US & Canada)' },
                { value: 'America/Los_Angeles', label: 'Pacific Time (US & Canada)' },
                { value: 'Europe/London', label: 'London (GMT)' },
                { value: 'Europe/Paris', label: 'Paris (CET)' },
                { value: 'Asia/Dubai', label: 'Dubai (GST)' },
                { value: 'Asia/Kolkata', label: 'Mumbai, Kolkata, New Delhi (IST)' },
                { value: 'Asia/Singapore', label: 'Singapore (SGT)' },
                { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
                { value: 'Australia/Sydney', label: 'Sydney (AEDT)' },
            ];
        }
    },
};