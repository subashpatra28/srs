// src/services/deviceService.ts
import { Device, DeviceFormData, DeviceLog, DeviceStatus, DeviceSummary } from '../types/devices.types';

const MOCK_DEVICES: Device[] = [
    {
        id: '1',
        deviceId: 'DEV001',
        deviceName: 'Main Entrance Scanner',
        type: 'Biometric',
        location: 'Building A - Main Entrance',
        status: 'Active',
        apiKey: 'sk_live_abc123xyz789',
        lastSync: '2024-01-20 09:30:00',
        createdAt: '2023-06-15',
        firmwareVersion: 'v2.1.0',
        ip: '192.168.1.100',
    },
    {
        id: '2',
        deviceId: 'DEV002',
        deviceName: 'HR Department RFID',
        type: 'RFID',
        location: 'Building A - HR Department',
        status: 'Active',
        apiKey: 'sk_live_def456uvw012',
        lastSync: '2024-01-20 09:28:00',
        createdAt: '2023-07-20',
        firmwareVersion: 'v1.8.5',
        ip: '192.168.1.101',
    },
    {
        id: '3',
        deviceId: 'DEV003',
        deviceName: 'Mobile App Gateway',
        type: 'Mobile',
        location: 'Cloud',
        status: 'Active',
        apiKey: 'sk_live_ghi789rst345',
        lastSync: '2024-01-20 09:35:00',
        createdAt: '2023-08-10',
        firmwareVersion: 'v3.0.0',
    },
    {
        id: '4',
        deviceId: 'DEV004',
        deviceName: 'Back Entrance Scanner',
        type: 'Face Recognition',
        location: 'Building B - Back Entrance',
        status: 'Offline',
        apiKey: 'sk_live_jkl012mno678',
        lastSync: '2024-01-19 18:00:00',
        createdAt: '2023-09-05',
        firmwareVersion: 'v2.0.0',
        ip: '192.168.1.102',
    },
    {
        id: '5',
        deviceId: 'DEV005',
        deviceName: 'Cafeteria RFID',
        type: 'RFID',
        location: 'Building A - Cafeteria',
        status: 'Inactive',
        apiKey: 'sk_live_pqr345stu901',
        lastSync: '2024-01-15 12:00:00',
        createdAt: '2023-10-12',
        firmwareVersion: 'v1.8.5',
        ip: '192.168.1.103',
    },
];

const MOCK_LOGS: DeviceLog[] = [
    { id: '1', deviceId: '1', employeeId: 'EMP001', employeeName: 'John Doe', timestamp: '2024-01-20 09:00:00', type: 'Check-In', status: 'Success' },
    { id: '2', deviceId: '1', employeeId: 'EMP002', employeeName: 'Jane Smith', timestamp: '2024-01-20 09:05:00', type: 'Check-In', status: 'Success' },
    { id: '3', deviceId: '1', employeeId: 'EMP003', employeeName: 'Mike Wilson', timestamp: '2024-01-20 09:10:00', type: 'Check-In', status: 'Failed' },
    { id: '4', deviceId: '1', employeeId: 'EMP001', employeeName: 'John Doe', timestamp: '2024-01-20 18:00:00', type: 'Check-Out', status: 'Success' },
    { id: '5', deviceId: '2', employeeId: 'EMP004', employeeName: 'Sarah Johnson', timestamp: '2024-01-20 08:55:00', type: 'Check-In', status: 'Success' },
];

const LOCATIONS = ['Building A - Main Entrance', 'Building A - HR Department', 'Building A - Cafeteria', 'Building B - Back Entrance', 'Building B - Reception', 'Cloud'];

export const deviceService = {
    getDevices: (): Promise<Device[]> => {
        return new Promise((resolve) => {
            setTimeout(() => resolve(MOCK_DEVICES), 500);
        });
    },

    getDeviceById: (id: string): Promise<Device | undefined> => {
        return new Promise((resolve) => {
            setTimeout(() => resolve(MOCK_DEVICES.find(d => d.id === id)), 500);
        });
    },

    registerDevice: (data: DeviceFormData): Promise<{ success: boolean; message?: string; apiKey?: string }> => {
        console.log('Registering device:', data);
        const apiKey = data.generateApiKey ? `sk_live_${Math.random().toString(36).substring(2, 15)}` : undefined;
        return new Promise((resolve) => {
            setTimeout(() => resolve({ success: true, message: 'Device registered successfully', apiKey }), 500);
        });
    },

    updateDevice: (id: string, data: DeviceFormData): Promise<{ success: boolean; message?: string }> => {
        console.log('Updating device:', id, data);
        return new Promise((resolve) => {
            setTimeout(() => resolve({ success: true, message: 'Device updated successfully' }), 500);
        });
    },

    deleteDevice: (id: string): Promise<{ success: boolean; message?: string }> => {
        console.log('Deleting device:', id);
        return new Promise((resolve) => {
            setTimeout(() => resolve({ success: true, message: 'Device deleted successfully' }), 500);
        });
    },

    toggleStatus: (id: string, status: DeviceStatus): Promise<{ success: boolean; message?: string }> => {
        console.log('Toggling status:', id, status);
        return new Promise((resolve) => {
            setTimeout(() => resolve({ success: true, message: `Device status changed to ${status}` }), 500);
        });
    },

    regenerateApiKey: (id: string): Promise<{ success: boolean; message?: string; apiKey?: string }> => {
        console.log('Regenerating API key:', id);
        const newApiKey = `sk_live_${Math.random().toString(36).substring(2, 15)}`;
        return new Promise((resolve) => {
            setTimeout(() => resolve({ success: true, message: 'API key regenerated successfully', apiKey: newApiKey }), 500);
        });
    },

    getDeviceLogs: (deviceId: string): Promise<DeviceLog[]> => {
        console.log('Fetching logs for device:', deviceId);
        return new Promise((resolve) => {
            setTimeout(() => resolve(MOCK_LOGS.filter(log => log.deviceId === deviceId)), 500);
        });
    },

    syncDevice: (id: string): Promise<{ success: boolean; message?: string }> => {
        console.log('Syncing device:', id);
        return new Promise((resolve) => {
            setTimeout(() => resolve({ success: true, message: 'Device synced successfully' }), 1000);
        });
    },

    getLocations: (): Promise<string[]> => {
        return Promise.resolve(LOCATIONS);
    },

    getDeviceSummary: (): Promise<DeviceSummary> => {
        return Promise.resolve({
            totalDevices: MOCK_DEVICES.length,
            activeDevices: MOCK_DEVICES.filter(d => d.status === 'Active').length,
            offlineDevices: MOCK_DEVICES.filter(d => d.status === 'Offline').length,
            totalAttendanceToday: 156,
        });
    },
};