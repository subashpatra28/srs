// src/types/index.ts

import type { ReactNode } from "react";

export interface MenuItem {
    id: string;
    label: string;
    icon: ReactNode; // allows JSX.Element OR null safely
    path?: string;
    badge?: number;
    children?: MenuItem[];
}

export interface NotificationItem {
    id: string;
    title: string;
    message: string;
    time: string;
    isRead: boolean;
    type: "info" | "success" | "warning" | "error";
}

export interface UserProfile {
    name: string;
    email: string;
    avatar: string;
    role: string;
}