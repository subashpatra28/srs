// src/types/notifications.types.ts

export type NotificationType = 'leave' | 'attendance' | 'system' | 'approval' | 'alert';
export type NotificationPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Notification {
    id: string;
    type: NotificationType;
    priority: NotificationPriority;
    title: string;
    message: string;
    isRead: boolean;
    createdAt: string;
    actionUrl?: string;
    metadata?: Record<string, unknown>;
}

export interface NotificationFilters {
    type?: NotificationType | 'All';
    priority?: NotificationPriority | 'All';
    status?: 'All' | 'Read' | 'Unread';
}

export interface NotificationSummary {
    total: number;
    unread: number;
    byType: {
        leave: number;
        attendance: number;
        system: number;
        approval: number;
        alert: number;
    };
}

export interface NotificationPreferences {
    leaveEnabled: boolean;
    attendanceEnabled: boolean;
    systemEnabled: boolean;
}
