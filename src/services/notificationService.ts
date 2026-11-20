// // src/services/notificationService.ts
// import { Notification, NotificationFilters, NotificationSummary } from '../types/notifications.types';

// const MOCK_NOTIFICATIONS: Notification[] = [
//     {
//         id: '1',
//         type: 'leave',
//         priority: 'medium',
//         title: 'Leave Request Approved',
//         message: 'Your leave request from Oct 1-3 has been approved by Manager Smith',
//         isRead: false,
//         createdAt: '2024-01-20 09:30:00',
//         actionUrl: '/leaves/1',
//         metadata: { leaveId: '1', status: 'approved' },
//     },
//     {
//         id: '2',
//         type: 'attendance',
//         priority: 'low',
//         title: 'Attendance Marked',
//         message: 'Your attendance was marked at 09:00 AM today',
//         isRead: true,
//         createdAt: '2024-01-20 09:00:00',
//         metadata: { checkInTime: '09:00:00' },
//     },
//     {
//         id: '3',
//         type: 'approval',
//         priority: 'high',
//         title: 'New Leave Request Pending',
//         message: 'John Doe has submitted a leave request awaiting your approval',
//         isRead: false,
//         createdAt: '2024-01-20 08:45:00',
//         actionUrl: '/leaves/approvals',
//         metadata: { requestId: '2', employeeName: 'John Doe' },
//     },
//     {
//         id: '4',
//         type: 'system',
//         priority: 'medium',
//         title: 'System Maintenance',
//         message: 'Scheduled maintenance on Jan 25 from 2:00 AM to 4:00 AM',
//         isRead: false,
//         createdAt: '2024-01-19 18:00:00',
//         metadata: { maintenanceDate: '2024-01-25' },
//     },
//     {
//         id: '5',
//         type: 'alert',
//         priority: 'urgent',
//         title: 'Late Arrival Alert',
//         message: 'You arrived 30 minutes late today. This is your 3rd late arrival this month',
//         isRead: false,
//         createdAt: '2024-01-19 09:35:00',
//         metadata: { lateMinutes: 30, count: 3 },
//     },
//     {
//         id: '6',
//         type: 'leave',
//         priority: 'medium',
//         title: 'Leave Request Rejected',
//         message: 'Your leave request for Feb 10-12 has been rejected. Reason: Peak business period',
//         isRead: true,
//         createdAt: '2024-01-18 14:00:00',
//         actionUrl: '/leaves/3',
//         metadata: { leaveId: '3', status: 'rejected', reason: 'Peak business period' },
//     },
// ];

// export const notificationService = {
//     getNotifications: (filters?: NotificationFilters): Promise<{ notifications: Notification[]; total: number }> => {
//         // console.log('Fetching notifications with filters:', filters);
//         let filteredNotifications = MOCK_NOTIFICATIONS;

//         if (filters) {
//             if (filters.type && filters.type !== 'All') {
//                 filteredNotifications = filteredNotifications.filter((n) => n.type === filters.type);
//             }
//             if (filters.priority && filters.priority !== 'All') {
//                 filteredNotifications = filteredNotifications.filter((n) => n.priority === filters.priority);
//             }
//             if (filters.status === 'Read') {
//                 filteredNotifications = filteredNotifications.filter((n) => n.isRead);
//             } else if (filters.status === 'Unread') {
//                 filteredNotifications = filteredNotifications.filter((n) => !n.isRead);
//             }
//         }

//         return new Promise((resolve) => {
//             setTimeout(() => {
//                 resolve({ notifications: filteredNotifications, total: filteredNotifications.length });
//             }, 500);
//         });
//     },

//     getNotificationSummary: (): Promise<NotificationSummary> => {
//         return Promise.resolve({
//             total: MOCK_NOTIFICATIONS.length,
//             unread: MOCK_NOTIFICATIONS.filter((n) => !n.isRead).length,
//             byType: {
//                 leave: MOCK_NOTIFICATIONS.filter((n) => n.type === 'leave').length,
//                 attendance: MOCK_NOTIFICATIONS.filter((n) => n.type === 'attendance').length,
//                 system: MOCK_NOTIFICATIONS.filter((n) => n.type === 'system').length,
//                 approval: MOCK_NOTIFICATIONS.filter((n) => n.type === 'approval').length,
//                 alert: MOCK_NOTIFICATIONS.filter((n) => n.type === 'alert').length,
//             },
//         });
//     },

//     markAsRead: (id: string): Promise<{ success: boolean }> => {
//         console.log('Marking notification as read:', id);
//         return new Promise((resolve) => {
//             setTimeout(() => resolve({ success: true }), 300);
//         });
//     },

//     markAllAsRead: (): Promise<{ success: boolean }> => {
//         console.log('Marking all notifications as read');
//         return new Promise((resolve) => {
//             setTimeout(() => resolve({ success: true }), 300);
//         });
//     },

//     deleteNotification: (id: string): Promise<{ success: boolean }> => {
//         console.log('Deleting notification:', id);
//         return new Promise((resolve) => {
//             setTimeout(() => resolve({ success: true }), 300);
//         });
//     },

//     getUnreadCount: (): Promise<number> => {
//         return Promise.resolve(MOCK_NOTIFICATIONS.filter((n) => !n.isRead).length);
//     },
// };
import axios from "axios";
import type { Notification, NotificationFilters, NotificationSummary, NotificationPreferences } from "../types/notifications.types";

const API_BASE = import.meta.env.VITE_API_BASE_URL;
import { tokenStore } from './tokenStore';
const authHeader = () => ({ Authorization: `Bearer ${tokenStore.get()}` });

export const notificationService = {
    stream: async (onNotification: (notification: Notification) => void, signal: AbortSignal): Promise<void> => {
        const response = await fetch(`${API_BASE}/notifications/stream?duration=30`, { headers: authHeader(), signal });
        if (!response.ok || !response.body) throw new Error(`Notification stream failed: ${response.status}`);
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (!signal.aborted) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const events = buffer.split('\n\n');
            buffer = events.pop() || '';
            events.forEach((event) => {
                const data = event.split('\n').find((line) => line.startsWith('data: '))?.slice(6);
                if (data) onNotification(JSON.parse(data) as Notification);
            });
        }
    },
    list: async (filters?: NotificationFilters): Promise<Notification[]> => {
        const res = await axios.get(`${API_BASE}/notifications`, { headers: authHeader(), params: filters });
        return res.data;
    },
    getSummary: async (): Promise<NotificationSummary> => {
        const res = await axios.get(`${API_BASE}/notifications/summary`, { headers: authHeader() });
        return res.data;
    },
    getPreferences: async (): Promise<NotificationPreferences> => {
        const res = await axios.get(`${API_BASE}/notifications/preferences`, { headers: authHeader() });
        return res.data;
    },
    updatePreferences: async (preferences: NotificationPreferences): Promise<NotificationPreferences> => {
        const res = await axios.put(`${API_BASE}/notifications/preferences`, preferences, { headers: authHeader() });
        return res.data;
    },
    markRead: async (id: string) => {
        const res = await axios.put(`${API_BASE}/notifications/${id}/read`, null, { headers: authHeader() });
        return res.data;
    },
    markAllRead: async () => {
        const res = await axios.put(`${API_BASE}/notifications/read-all`, null, { headers: authHeader() });
        return res.data;
    },
    remove: async (id: string) => {
        const res = await axios.delete(`${API_BASE}/notifications/${id}`, { headers: authHeader() });
        return res.data;
    },
};
