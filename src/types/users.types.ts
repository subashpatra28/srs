// src/types/users.types.ts

export type UserRole = 'Admin' | 'Manager' | 'Employee';
export type UserStatus = 'Active' | 'Inactive';

export interface User {
    id: string;
    employeeId: string;
    email: string;
    name: string;
    firstName: string;
    lastName: string;
    department: string;
    role: UserRole;
    status: UserStatus;
    phone: string;
    deviceEmpCode?: string;
    managerId?: string;
    probationEndDate?: string | null;
    probationStatus?: string;
    createdAt: string;
    lastLogin?: string;
}

export interface UserFormData {
    employeeId: string;
    email: string;
    firstName: string;
    lastName: string;
    department: string;
    role: UserRole;
    phone: string;
    deviceEmpCode?: string;
    password?: string;
}

export interface UserFilters {
    role?: UserRole | 'All';
    department?: string | 'All';
    status?: UserStatus | 'All';
    search?: string;
}

export interface UserSummary {
    totalLeaves: number;
    usedLeaves: number;
    pendingLeaves: number;
    totalAttendance: number;
    presentDays: number;
    absentDays: number;
    lateDays: number;
}
