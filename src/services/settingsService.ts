// src/services/settingsService.ts
import { SystemSettings, AuditLog, AuditLogFilters, TimezoneOption } from '../types/settings.types';

const MOCK_SETTINGS: SystemSettings = {
    workingHoursStart: '09:00',
    workingHoursEnd: '18:00',
    lateMarkThreshold: 15,
    halfDayThreshold: 4,
    annualLeaveAllocation: 20,
    sickLeaveAllocation: 10,
    casualLeaveAllocation: 12,
    emailNotificationsEnabled: true,
    timezone: 'Asia/Kolkata',
    weekStartDay: 'Monday',
    overtimeEnabled: true,
    overtimeRate: 1.5,
};

const MOCK_AUDIT_LOGS: AuditLog[] = [
    {
        id: '1',
        timestamp: '2024-01-20 09:30:00',
        userId: 'EMP003',
        userName: 'Admin User',
        userRole: 'Admin',
        action: 'UPDATE',
        tableAffected: 'users',
        details: { userId: 'EMP001', field: 'role', oldValue: 'Employee', newValue: 'Manager' },
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0',
    },
    {
        id: '2',
        timestamp: '2024-01-20 10:15:00',
        userId: 'EMP003',
        userName: 'Admin User',
        userRole: 'Admin',
        action: 'DELETE',
        tableAffected: 'devices',
        details: { deviceId: 'DEV005', reason: 'Device decommissioned' },
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0',
    },
    {
        id: '3',
        timestamp: '2024-01-20 11:00:00',
        userId: 'EMP002',
        userName: 'Jane Smith',
        userRole: 'Manager',
        action: 'APPROVE',
        tableAffected: 'leave_requests',
        details: { leaveId: 'LR001', employeeId: 'EMP001', days: 3 },
        ipAddress: '192.168.1.101',
        userAgent: 'Mozilla/5.0',
    },
    {
        id: '4',
        timestamp: '2024-01-20 12:30:00',
        userId: 'EMP003',
        userName: 'Admin User',
        userRole: 'Admin',
        action: 'EXPORT',
        tableAffected: 'attendance',
        details: { dateRange: '2024-01-01 to 2024-01-20', format: 'CSV' },
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0',
    },
    {
        id: '5',
        timestamp: '2024-01-20 14:00:00',
        userId: 'EMP001',
        userName: 'John Doe',
        userRole: 'Employee',
        action: 'LOGIN',
        tableAffected: undefined,
        details: { loginMethod: 'password' },
        ipAddress: '192.168.1.102',
        userAgent: 'Mozilla/5.0',
    },
];

const TIMEZONES: TimezoneOption[] = [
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

const ACTION_TYPES: string[] = ['ALL', 'CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'EXPORT', 'APPROVE', 'REJECT'];

export const settingsService = {
    getSettings: (): Promise<SystemSettings> => {
        return new Promise((resolve) => {
            setTimeout(() => resolve(MOCK_SETTINGS), 500);
        });
    },

    updateSettings: (settings: SystemSettings): Promise<{ success: boolean; message?: string }> => {
        console.log('Updating settings:', settings);
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve({ success: true, message: 'Settings updated successfully' });
            }, 500);
        });
    },

    getAuditLogs: (filters?: AuditLogFilters): Promise<{ logs: AuditLog[]; total: number }> => {
        console.log('Fetching audit logs with filters:', filters);
        let filteredLogs = MOCK_AUDIT_LOGS;

        if (filters) {
            if (filters.startDate && filters.endDate) {
                filteredLogs = filteredLogs.filter(
                    (log) => log.timestamp >= filters.startDate! && log.timestamp <= filters.endDate!
                );
            }
            if (filters.userId) {
                filteredLogs = filteredLogs.filter((log) => log.userId === filters.userId);
            }
            if (filters.actionType && filters.actionType !== 'ALL') {
                filteredLogs = filteredLogs.filter((log) => log.action === filters.actionType);
            }
            if (filters.tableAffected) {
                filteredLogs = filteredLogs.filter((log) => log.tableAffected === filters.tableAffected);
            }
        }

        return new Promise((resolve) => {
            setTimeout(() => {
                resolve({ logs: filteredLogs, total: filteredLogs.length });
            }, 500);
        });
    },

    exportAuditLogs: (filters?: AuditLogFilters): Promise<{ success: boolean; url?: string }> => {
        console.log('Exporting audit logs:', filters);
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve({ success: true, url: '/downloads/audit-logs.csv' });
            }, 1000);
        });
    },

    getTimezones: (): Promise<TimezoneOption[]> => {
        return Promise.resolve(TIMEZONES);
    },

    getActionTypes: (): Promise<string[]> => {
        return Promise.resolve(ACTION_TYPES);
    },

    getUsers: (): Promise<{ id: string; name: string; role: string }[]> => {
        return Promise.resolve([
            { id: 'EMP001', name: 'John Doe', role: 'Employee' },
            { id: 'EMP002', name: 'Jane Smith', role: 'Manager' },
            { id: 'EMP003', name: 'Admin User', role: 'Admin' },
        ]);
    },
};