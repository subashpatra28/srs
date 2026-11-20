
import axios from "axios";
import type { SystemSettings, AuditLog, AuditLogFilters, TimezoneOption, NotificationDelivery, DataResidency } from "../types/settings.types";

const API_BASE = import.meta.env.VITE_API_BASE_URL;
import { tokenStore } from './tokenStore';
const authHeader = () => ({ Authorization: `Bearer ${tokenStore.get()}` });

export interface Holiday { id: number; date: string; name: string; }

export const settingsService = {
    getNotificationDeliveries: async (status?: string): Promise<NotificationDelivery[]> => (await axios.get(`${API_BASE}/settings/notification-deliveries`, { headers: authHeader(), params: { status } })).data,
    getDataResidency: async (): Promise<DataResidency> => (await axios.get(`${API_BASE}/settings/data-residency`, { headers: authHeader() })).data,
    getHolidays: async (): Promise<Holiday[]> => (await axios.get(`${API_BASE}/settings/holidays`, { headers: authHeader() })).data,
    createHoliday: async (date: string, name: string): Promise<Holiday> => (await axios.post(`${API_BASE}/settings/holidays`, { date, name }, { headers: authHeader() })).data,
    deleteHoliday: async (id: number): Promise<void> => { await axios.delete(`${API_BASE}/settings/holidays/${id}`, { headers: authHeader() }); },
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
