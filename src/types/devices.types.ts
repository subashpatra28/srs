// src/types/devices.types.ts

export type DeviceType = 'Biometric' | 'RFID' | 'Mobile' | 'Face Recognition';
export type DeviceStatus = 'Active' | 'Inactive' | 'Offline';

export interface Device {
    id: string;
    deviceId: string;
    deviceName: string;
    type: DeviceType;
    location: string;
    status: DeviceStatus;
    apiKey: string;
    lastSync: string;
    createdAt: string;
    firmwareVersion?: string;
    ip?: string;
    latitude?: number;
    longitude?: number;
    geofenceRadiusMeters?: number;
}

export interface DeviceFormData {
    deviceId: string;
    deviceName: string;
    type: DeviceType;
    location: string;
    generateApiKey: boolean;
    ipAddress?: string;
    latitude?: number;
    longitude?: number;
    geofenceRadiusMeters?: number;
}

export interface DeviceLog {
    id: string;
    deviceId: string;
    employeeId: string;
    employeeName: string;
    timestamp: string;
    type: 'Check-In' | 'Check-Out';
    status: 'Success' | 'Failed';
}

export interface DeviceFilters {
    type?: DeviceType | 'All';
    status?: DeviceStatus | 'All';
    location?: string | 'All';
    search?: string;
}

export interface DeviceSummary {
    totalDevices: number;
    activeDevices: number;
    offlineDevices: number;
    totalAttendanceToday: number;
}
