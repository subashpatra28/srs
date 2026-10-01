// src/types/index.ts

import type { ReactNode } from "react";

export interface MenuItem {
    id: string;
    label: string;
    icon: ReactNode; // allows JSX.Element OR null safely
    path?: string;
    badge?: number;
    children?: MenuItem[];
    roles?: string[];
}

export interface UserProfile {
    employeeId: string;
    name: string;
    firstName?: string;
    lastName?: string;
    email: string;
    avatar: string;
    profilePicture?: string;
    role: string;
    department: string;
    phone: string;
    joinDate: string; // ISO string
}

export interface NotificationItem {
    id: string;
    title: string;
    message: string;
    time: string;
    isRead: boolean;
    type: 'info' | 'success' | 'warning' | 'error';
}