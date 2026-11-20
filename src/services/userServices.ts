// // src/services/userService.ts
// import { User, UserFormData, UserSummary, UserStatus } from '../types/users.types';

// const MOCK_USERS: User[] = [
//     {
//         id: '1',
//         employeeId: 'EMP001',
//         email: 'john.doe@company.com',
//         firstName: 'John',
//         lastName: 'Doe',
//         department: 'Engineering',
//         role: 'Employee',
//         status: 'Active',
//         phone: '+1 234 567 8901',
//         createdAt: '2023-01-15',
//         lastLogin: '2024-01-20',
//     },
//     {
//         id: '2',
//         employeeId: 'EMP002',
//         email: 'jane.smith@company.com',
//         firstName: 'Jane',
//         lastName: 'Smith',
//         department: 'HR',
//         role: 'Manager',
//         status: 'Active',
//         phone: '+1 234 567 8902',
//         createdAt: '2023-02-20',
//         lastLogin: '2024-01-19',
//     },
//     {
//         id: '3',
//         employeeId: 'EMP003',
//         email: 'admin@company.com',
//         firstName: 'Admin',
//         lastName: 'User',
//         department: 'IT',
//         role: 'Admin',
//         status: 'Active',
//         phone: '+1 234 567 8903',
//         createdAt: '2022-12-01',
//         lastLogin: '2024-01-20',
//     },
//     {
//         id: '4',
//         employeeId: 'EMP004',
//         email: 'mike.wilson@company.com',
//         firstName: 'Mike',
//         lastName: 'Wilson',
//         department: 'Engineering',
//         role: 'Employee',
//         status: 'Inactive',
//         phone: '+1 234 567 8904',
//         createdAt: '2023-03-10',
//         lastLogin: '2023-12-15',
//     },
// ];

// const DEPARTMENTS = ['Engineering', 'HR', 'Finance', 'Marketing', 'Sales', 'IT', 'Operations'];

// export const userService = {
//     getUsers: (): Promise<User[]> => {
//         return Promise.resolve(MOCK_USERS);
//     },

//     getUserById: (id: string): Promise<User | undefined> => {
//         return Promise.resolve(MOCK_USERS.find(u => u.id === id));
//     },

//     // ✅ FIX: Use underscore prefix for intentionally unused parameters
//     addUser: (data: UserFormData): Promise<{ success: boolean; message?: string }> => {
//         console.log('Adding user:', data);
//         // Simulate API delay
//         return new Promise((resolve) => {
//             setTimeout(() => resolve({ success: true, message: 'User added successfully' }), 500);
//         });
//     },

//     updateUser: (id: string, data: UserFormData): Promise<{ success: boolean; message?: string }> => {
//         console.log('Updating user:', id, data);
//         const userIndex = MOCK_USERS.findIndex(u => u.id === id);

//         if (userIndex === -1) {
//             return Promise.resolve({ success: false, message: 'User not found' });
//         }

//         // Update mock data
//         MOCK_USERS[userIndex] = {
//             ...MOCK_USERS[userIndex],
//             ...data,
//         };

//         return Promise.resolve({ success: true, message: 'User updated successfully' });
//     },

//     deleteUser: (id: string): Promise<{ success: boolean; message?: string }> => {
//         console.log('Deleting user:', id);
//         const userIndex = MOCK_USERS.findIndex(u => u.id === id);

//         if (userIndex === -1) {
//             return Promise.resolve({ success: false, message: 'User not found' });
//         }

//         // Remove from mock data
//         MOCK_USERS.splice(userIndex, 1);

//         return Promise.resolve({ success: true, message: 'User deleted successfully' });
//     },

//     toggleStatus: (id: string, status: UserStatus): Promise<{ success: boolean; message?: string }> => {
//         console.log('Toggling status:', id, status);
//         const user = MOCK_USERS.find(u => u.id === id);

//         if (!user) {
//             return Promise.resolve({ success: false, message: 'User not found' });
//         }

//         user.status = status;

//         return Promise.resolve({ success: true, message: `User status changed to ${status}` });
//     },

//     resetPassword: (id: string): Promise<{ success: boolean; message?: string }> => {
//         console.log('Resetting password:', id);
//         const user = MOCK_USERS.find(u => u.id === id);

//         if (!user) {
//             return Promise.resolve({ success: false, message: 'User not found' });
//         }

//         return Promise.resolve({ success: true, message: 'Password reset successfully' });
//     },

//     initializeLeaveBalance: (id: string): Promise<{ success: boolean; message?: string }> => {
//         console.log('Initializing leave balance:', id);
//         const user = MOCK_USERS.find(u => u.id === id);

//         if (!user) {
//             return Promise.resolve({ success: false, message: 'User not found' });
//         }

//         return Promise.resolve({ success: true, message: 'Leave balance initialized' });
//     },

//     getUserSummary: (id: string): Promise<UserSummary> => {
//         const user = MOCK_USERS.find(u => u.id === id);

//         if (!user) {
//             return Promise.resolve({
//                 totalLeaves: 0,
//                 usedLeaves: 0,
//                 pendingLeaves: 0,
//                 totalAttendance: 0,
//                 presentDays: 0,
//                 absentDays: 0,
//                 lateDays: 0,
//             });
//         }

//         // Return different data based on user role (more realistic mock)
//         if (user.role === 'Admin') {
//             return Promise.resolve({
//                 totalLeaves: 50,
//                 usedLeaves: 20,
//                 pendingLeaves: 1,
//                 totalAttendance: 300,
//                 presentDays: 290,
//                 absentDays: 5,
//                 lateDays: 2,
//             });
//         }

//         return Promise.resolve({
//             totalLeaves: 42,
//             usedLeaves: 17,
//             pendingLeaves: 2,
//             totalAttendance: 250,
//             presentDays: 230,
//             absentDays: 15,
//             lateDays: 5,
//         });
//     },


//     getDepartments: (): Promise<string[]> => {
//         return Promise.resolve(DEPARTMENTS);
//     },
// };
import axios from "axios";
import type { User, UserFormData, UserFilters, UserSummary } from "../types/users.types";

const API_BASE = import.meta.env.VITE_API_BASE_URL;
import { tokenStore } from './tokenStore';
const authHeader = () => ({ Authorization: `Bearer ${tokenStore.get()}` });

export const userServices = {
    list: async (filters?: UserFilters): Promise<User[]> => {
        const res = await axios.get(`${API_BASE}/users`, { headers: authHeader(), params: filters });
        return res.data;
    },
    get: async (id: string): Promise<User> => {                      // ✅ new
        const res = await axios.get(`${API_BASE}/users/${id}`, { headers: authHeader() });
        return res.data;
    },
    create: async (data: UserFormData): Promise<User> => {
        const res = await axios.post(`${API_BASE}/users`, data, { headers: authHeader() });
        return res.data;
    },
    update: async (id: string, data: UserFormData): Promise<User> => {
        const res = await axios.put(`${API_BASE}/users/${id}`, data, { headers: authHeader() });
        return res.data;
    },
    assignManager: async (id: string, managerId: number | null): Promise<User> => {
        const res = await axios.put(`${API_BASE}/users/${id}/manager`, { managerId }, { headers: authHeader() });
        return res.data;
    },
    importCsv: async (file: File): Promise<{ created: number; temporaryPasswordsGenerated: number; errors: Array<{ row: number; error: string }> }> => {
        const formData = new FormData();
        formData.append('file', file);
        const res = await axios.post(`${API_BASE}/users/import`, formData, {
            headers: { ...authHeader(), 'Content-Type': 'multipart/form-data' },
        });
        return res.data;
    },
    toggleStatus: async (id: string): Promise<User> => {
        const res = await axios.put(`${API_BASE}/users/${id}/toggle-status`, null, { headers: authHeader() });
        return res.data;
    },
    resetPassword: async (id: string): Promise<{ message: string }> => {
        const res = await axios.post(`${API_BASE}/users/${id}/reset-password`, null, { headers: authHeader() });
        return res.data;
    },
    remove: async (id: string) => {
        const res = await axios.delete(`${API_BASE}/users/${id}`, { headers: authHeader() });
        return res.data;
    },
    getSummary: async (id: string): Promise<UserSummary> => {
        const res = await axios.get(`${API_BASE}/users/${id}/summary`, { headers: authHeader() });
        return res.data;
    },
    // ✅ NEW — hits real /departments endpoint
    getDepartments: async (): Promise<string[]> => {
        const res = await axios.get(`${API_BASE}/departments`, { headers: authHeader() });
        // assuming backend returns [{id, name}, ...] — adjust if it returns plain strings
        return res.data.map((d: { name: string }) => d.name);
    },
    createDepartment: async (name: string): Promise<{ id: number; name: string }> => {
        const res = await axios.post(`${API_BASE}/departments`, { name }, { headers: authHeader() });
        return res.data;
    },
    updateDepartment: async (id: number, name: string): Promise<{ id: number; name: string }> => {
        const res = await axios.put(`${API_BASE}/departments/${id}`, { name }, { headers: authHeader() });
        return res.data;
    },
    deleteDepartment: async (id: number): Promise<{ message: string }> => {
        const res = await axios.delete(`${API_BASE}/departments/${id}`, { headers: authHeader() });
        return res.data;
    },
    initializeLeaveBalance: async (id: string): Promise<{ message: string }> => {
        const res = await axios.post(`${API_BASE}/users/${id}/initialize-leave-balance`, null, { headers: authHeader() });
        return res.data;
    },
    exportMyData: async (): Promise<Record<string, unknown>> => {
        const res = await axios.get(`${API_BASE}/users/me/data-export`, { headers: authHeader() });
        return res.data;
    },
    requestErasure: async (reason?: string): Promise<{ id: number; status: string }> => {
        const res = await axios.post(`${API_BASE}/users/me/erasure-request`, { reason: reason || '' }, { headers: authHeader() });
        return res.data;
    },
    getConsents: async (): Promise<Array<{ type: string; policyVersion: string; granted: boolean; grantedAt?: string | null }>> => {
        const res = await axios.get(`${API_BASE}/users/me/consents`, { headers: authHeader() });
        return res.data;
    },
    updateConsent: async (type: string, granted: boolean, policyVersion = '1.0') => {
        const res = await axios.put(`${API_BASE}/users/me/consents/${type}`, { granted, policyVersion }, { headers: authHeader() });
        return res.data;
    },
    onboarding: {
        mine: async (): Promise<Array<Record<string, unknown>>> => {
            const res = await axios.get(`${API_BASE}/onboarding/me`, { headers: authHeader() });
            return res.data;
        },
        update: async (taskId: number, status: string): Promise<Record<string, unknown>> => {
            const res = await axios.patch(`${API_BASE}/onboarding/me/${taskId}`, { status }, { headers: authHeader() });
            return res.data;
        },
        create: async (data: { userId: number; title: string; category?: string; dueDate?: string; notes?: string }) => {
            const res = await axios.post(`${API_BASE}/onboarding`, data, { headers: authHeader() });
            return res.data;
        },
        list: async (userId?: number): Promise<Array<Record<string, unknown>>> => {
            const res = await axios.get(`${API_BASE}/onboarding`, { headers: authHeader(), params: userId ? { user_id: userId } : undefined });
            return res.data;
        },
        templates: {
            list: async (): Promise<Array<{ id: number; name: string; tasks: Array<{ title: string; category?: string }> }>> => (await axios.get(`${API_BASE}/onboarding/templates`, { headers: authHeader() })).data,
            create: async (name: string, tasks: Array<{ title: string; category?: string }>) => (await axios.post(`${API_BASE}/onboarding/templates`, { name, tasks }, { headers: authHeader() })).data,
            update: async (id: number, name: string, tasks: Array<{ title: string; category?: string }>) => (await axios.put(`${API_BASE}/onboarding/templates/${id}`, { name, tasks }, { headers: authHeader() })).data,
            apply: async (templateId: number, userId: number) => (await axios.post(`${API_BASE}/onboarding/templates/${templateId}/apply/${userId}`, null, { headers: authHeader() })).data,
        },
    },
    organizationChart: async (): Promise<Array<Record<string, unknown>>> => {
        const res = await axios.get(`${API_BASE}/users/org-chart`, { headers: authHeader() });
        return res.data;
    },
    updateProbation: async (id: string, data: { endDate?: string; status: string }) => {
        const res = await axios.put(`${API_BASE}/users/${id}/probation`, data, { headers: authHeader() });
        return res.data;
    },
};
