// // src/services/deviceService.ts
// import { Device, DeviceFormData, DeviceLog, DeviceStatus, DeviceSummary } from '../types/devices.types';

// const MOCK_DEVICES: Device[] = [
//     {
//         id: '1',
//         deviceId: 'DEV001',
//         deviceName: 'Main Entrance Scanner',
//         type: 'Biometric',
//         location: 'Building A - Main Entrance',
//         status: 'Active',
//         apiKey: 'sk_live_abc123xyz789',
//         lastSync: '2024-01-20 09:30:00',
//         createdAt: '2023-06-15',
//         firmwareVersion: 'v2.1.0',
//         ip: '192.168.1.100',
//     },
//     {
//         id: '2',
//         deviceId: 'DEV002',
//         deviceName: 'HR Department RFID',
//         type: 'RFID',
//         location: 'Building A - HR Department',
//         status: 'Active',
//         apiKey: 'sk_live_def456uvw012',
//         lastSync: '2024-01-20 09:28:00',
//         createdAt: '2023-07-20',
//         firmwareVersion: 'v1.8.5',
//         ip: '192.168.1.101',
//     },
//     {
//         id: '3',
//         deviceId: 'DEV003',
//         deviceName: 'Mobile App Gateway',
//         type: 'Mobile',
//         location: 'Cloud',
//         status: 'Active',
//         apiKey: 'sk_live_ghi789rst345',
//         lastSync: '2024-01-20 09:35:00',
//         createdAt: '2023-08-10',
//         firmwareVersion: 'v3.0.0',
//     },
//     {
//         id: '4',
//         deviceId: 'DEV004',
//         deviceName: 'Back Entrance Scanner',
//         type: 'Face Recognition',
//         location: 'Building B - Back Entrance',
//         status: 'Offline',
//         apiKey: 'sk_live_jkl012mno678',
//         lastSync: '2024-01-19 18:00:00',
//         createdAt: '2023-09-05',
//         firmwareVersion: 'v2.0.0',
//         ip: '192.168.1.102',
//     },
//     {
//         id: '5',
//         deviceId: 'DEV005',
//         deviceName: 'Cafeteria RFID',
//         type: 'RFID',
//         location: 'Building A - Cafeteria',
//         status: 'Inactive',
//         apiKey: 'sk_live_pqr345stu901',
//         lastSync: '2024-01-15 12:00:00',
//         createdAt: '2023-10-12',
//         firmwareVersion: 'v1.8.5',
//         ip: '192.168.1.103',
//     },
// ];

// const MOCK_LOGS: DeviceLog[] = [
//     { id: '1', deviceId: '1', employeeId: 'EMP001', employeeName: 'John Doe', timestamp: '2024-01-20 09:00:00', type: 'Check-In', status: 'Success' },
//     { id: '2', deviceId: '1', employeeId: 'EMP002', employeeName: 'Jane Smith', timestamp: '2024-01-20 09:05:00', type: 'Check-In', status: 'Success' },
//     { id: '3', deviceId: '1', employeeId: 'EMP003', employeeName: 'Mike Wilson', timestamp: '2024-01-20 09:10:00', type: 'Check-In', status: 'Failed' },
//     { id: '4', deviceId: '1', employeeId: 'EMP001', employeeName: 'John Doe', timestamp: '2024-01-20 18:00:00', type: 'Check-Out', status: 'Success' },
//     { id: '5', deviceId: '2', employeeId: 'EMP004', employeeName: 'Sarah Johnson', timestamp: '2024-01-20 08:55:00', type: 'Check-In', status: 'Success' },
// ];

// const LOCATIONS = ['Building A - Main Entrance', 'Building A - HR Department', 'Building A - Cafeteria', 'Building B - Back Entrance', 'Building B - Reception', 'Cloud'];

// export const deviceService = {
//     getDevices: (): Promise<Device[]> => {
//         return new Promise((resolve) => {
//             setTimeout(() => resolve(MOCK_DEVICES), 500);
//         });
//     },

//     getDeviceById: (id: string): Promise<Device | undefined> => {
//         return new Promise((resolve) => {
//             setTimeout(() => resolve(MOCK_DEVICES.find(d => d.id === id)), 500);
//         });
//     },

//     registerDevice: (data: DeviceFormData): Promise<{ success: boolean; message?: string; apiKey?: string }> => {
//         console.log('Registering device:', data);
//         const apiKey = data.generateApiKey ? `sk_live_${Math.random().toString(36).substring(2, 15)}` : undefined;
//         return new Promise((resolve) => {
//             setTimeout(() => resolve({ success: true, message: 'Device registered successfully', apiKey }), 500);
//         });
//     },

//     updateDevice: (id: string, data: DeviceFormData): Promise<{ success: boolean; message?: string }> => {
//         console.log('Updating device:', id, data);
//         return new Promise((resolve) => {
//             setTimeout(() => resolve({ success: true, message: 'Device updated successfully' }), 500);
//         });
//     },

//     deleteDevice: (id: string): Promise<{ success: boolean; message?: string }> => {
//         console.log('Deleting device:', id);
//         return new Promise((resolve) => {
//             setTimeout(() => resolve({ success: true, message: 'Device deleted successfully' }), 500);
//         });
//     },

//     toggleStatus: (id: string, status: DeviceStatus): Promise<{ success: boolean; message?: string }> => {
//         console.log('Toggling status:', id, status);
//         return new Promise((resolve) => {
//             setTimeout(() => resolve({ success: true, message: `Device status changed to ${status}` }), 500);
//         });
//     },

//     regenerateApiKey: (id: string): Promise<{ success: boolean; message?: string; apiKey?: string }> => {
//         console.log('Regenerating API key:', id);
//         const newApiKey = `sk_live_${Math.random().toString(36).substring(2, 15)}`;
//         return new Promise((resolve) => {
//             setTimeout(() => resolve({ success: true, message: 'API key regenerated successfully', apiKey: newApiKey }), 500);
//         });
//     },

//     getDeviceLogs: (deviceId: string): Promise<DeviceLog[]> => {
//         console.log('Fetching logs for device:', deviceId);
//         return new Promise((resolve) => {
//             setTimeout(() => resolve(MOCK_LOGS.filter(log => log.deviceId === deviceId)), 500);
//         });
//     },

//     syncDevice: (id: string): Promise<{ success: boolean; message?: string }> => {
//         console.log('Syncing device:', id);
//         return new Promise((resolve) => {
//             setTimeout(() => resolve({ success: true, message: 'Device synced successfully' }), 1000);
//         });
//     },

//     getLocations: (): Promise<string[]> => {
//         return Promise.resolve(LOCATIONS);
//     },

//     getDeviceSummary: (): Promise<DeviceSummary> => {
//         return Promise.resolve({
//             totalDevices: MOCK_DEVICES.length,
//             activeDevices: MOCK_DEVICES.filter(d => d.status === 'Active').length,
//             offlineDevices: MOCK_DEVICES.filter(d => d.status === 'Offline').length,
//             totalAttendanceToday: 156,
//         });
//     },
// };
// src/services/deviceService.ts
// src/services/deviceService.ts
// src/services/deviceService.ts
import axios from "axios";
import type { Device, DeviceFormData, DeviceSummary, DeviceLog, DeviceStatus } from "../types/devices.types";

const API_BASE = import.meta.env.VITE_API_BASE_URL;
const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem("token")}` });

export const deviceService = {
    // ✅ Get all devices
    getDevices: async (): Promise<Device[]> => {
        const res = await axios.get(`${API_BASE}/devices`, { headers: authHeader() });
        return res.data;
    },

    // ✅ List all devices
    list: async (): Promise<Device[]> => {
        const res = await axios.get(`${API_BASE}/devices`, { headers: authHeader() });
        return res.data;
    },

    // ✅ Get device by ID
    getDeviceById: async (id: string): Promise<Device | null> => {
        try {
            const res = await axios.get(`${API_BASE}/devices/${id}`, { headers: authHeader() });
            return res.data;
        } catch (error) {
            console.error(`Failed to fetch device ${id}:`, error);
            return null;
        }
    },

    // ✅ Register new device
    register: async (data: DeviceFormData): Promise<{ success: boolean; apiKey?: string; message?: string; data?: Device }> => {
        try {
            const res = await axios.post(`${API_BASE}/devices`, data, { headers: authHeader() });
            return {
                success: true,
                apiKey: res.data.apiKey,
                message: 'Device registered successfully',
                data: res.data,
            };
        } catch (error) {
            console.error('Failed to register device:', error);
            return {
                success: false,
                message: error instanceof Error ? error.message : 'Failed to register device',
            };
        }
    },

    // ✅ Alias for register (backward compatibility)
    registerDevice: async (data: DeviceFormData): Promise<{ success: boolean; apiKey?: string; message?: string; data?: Device }> => {
        return deviceService.register(data);
    },

    // ✅ Update device
    update: async (id: string, data: DeviceFormData): Promise<{ success: boolean; message?: string; data?: Device }> => {
        try {
            const res = await axios.put(`${API_BASE}/devices/${id}`, data, { headers: authHeader() });
            return {
                success: true,
                message: 'Device updated successfully',
                data: res.data,
            };
        } catch (error) {
            console.error('Failed to update device:', error);
            return {
                success: false,
                message: error instanceof Error ? error.message : 'Failed to update device',
            };
        }
    },

    // ✅ Alias for update (backward compatibility)
    updateDevice: async (id: string, data: DeviceFormData): Promise<{ success: boolean; message?: string; data?: Device }> => {
        return deviceService.update(id, data);
    },

    // ✅ Delete device
    delete: async (id: string): Promise<{ success: boolean; message?: string }> => {
        try {
            const res = await axios.delete(`${API_BASE}/devices/${id}`, { headers: authHeader() });
            return res.data;
        } catch (error) {
            console.error('Failed to delete device:', error);
            return {
                success: false,
                message: error instanceof Error ? error.message : 'Failed to delete device',
            };
        }
    },

    // ✅ Toggle device status (Active/Inactive)
    toggleStatus: async (id: string, status: DeviceStatus): Promise<{ success: boolean; message?: string }> => {
        try {
            const res = await axios.put(
                `${API_BASE}/devices/${id}/status`,
                { status },
                { headers: authHeader() }
            );
            return res.data;
        } catch (error) {
            console.error(`Failed to toggle status for device ${id}:`, error);
            return { success: false, message: "Failed to update device status" };
        }
    },

    // ✅ Test device connection
    testConnection: async (id: string): Promise<{ success: boolean; message?: string }> => {
        try {
            const res = await axios.post(`${API_BASE}/devices/${id}/test`, null, { headers: authHeader() });
            return res.data;
        } catch (error) {
            console.error(`Failed to test connection for device ${id}:`, error);
            return { success: false, message: "Failed to test connection" };
        }
    },

    // ✅ Regenerate API key
    regenerateKey: async (id: string): Promise<{ success: boolean; apiKey?: string; message?: string }> => {
        try {
            const res = await axios.post(`${API_BASE}/devices/${id}/regenerate-key`, null, { headers: authHeader() });
            return res.data;
        } catch (error) {
            console.error(`Failed to regenerate key for device ${id}:`, error);
            return { success: false, message: "Failed to regenerate API key" };
        }
    },

    // ✅ Alias for regenerateKey (backward compatibility)
    regenerateApiKey: async (id: string): Promise<{ success: boolean; apiKey?: string; message?: string }> => {
        return deviceService.regenerateKey(id);
    },

    // ✅ Get device logs
    getDeviceLogs: async (deviceId: string): Promise<DeviceLog[]> => {
        try {
            const res = await axios.get(`${API_BASE}/devices/${deviceId}/logs`, { headers: authHeader() });
            return res.data;
        } catch (error) {
            console.error(`Failed to fetch logs for device ${deviceId}:`, error);
            return [];
        }
    },

    // ✅ Sync device
    syncDevice: async (id: string): Promise<{ success: boolean; message?: string }> => {
        try {
            const res = await axios.post(`${API_BASE}/devices/${id}/sync`, null, { headers: authHeader() });
            return res.data;
        } catch (error) {
            console.error(`Failed to sync device ${id}:`, error);
            return { success: false, message: "Failed to sync device" };
        }
    },

    // ✅ Get available locations
    getLocations: async (): Promise<string[]> => {
        try {
            const res = await axios.get(`${API_BASE}/devices/locations`, { headers: authHeader() });
            return res.data;
        } catch (error) {
            console.error("Failed to fetch locations:", error);
            return [];
        }
    },

    // ✅ Get device summary
    getSummary: async (): Promise<DeviceSummary> => {
        try {
            const res = await axios.get(`${API_BASE}/devices/summary`, { headers: authHeader() });
            return res.data;
        } catch (error) {
            console.error("Failed to fetch device summary:", error);
            return {
                totalDevices: 0,
                activeDevices: 0,
                offlineDevices: 0,
                totalAttendanceToday: 0,
            };
        }
    }
};