// src/types/settings.types.ts

export interface SystemSettings {
    workingHoursStart: string;
    workingHoursEnd: string;
    lateMarkThreshold: number; // in minutes
    halfDayThreshold: number; // in hours
    annualLeaveAllocation: number;
    sickLeaveAllocation: number;
    casualLeaveAllocation: number;
    emailNotificationsEnabled: boolean;
    timezone: string;
    weekStartDay: string;
    overtimeEnabled: boolean;
    overtimeRate: number;
}

export interface AuditLog {
    id: string;
    timestamp: string;
    userId: string;
    userName: string;
    userRole: string;
    action: string;
    tableAffected?: string;
    details: Record<string, unknown>;
    ipAddress: string;
    userAgent?: string;
}

export interface AuditLogFilters {
    startDate?: string;
    endDate?: string;
    userId?: string;
    actionType?: string;
    tableAffected?: string;
}

export type AuditActionType = 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT' | 'EXPORT' | 'ALL';

export interface TimezoneOption {
    value: string;
    label: string;
}