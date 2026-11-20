import axios from "axios";
import type { Device, DeviceFormData, DeviceSummary, DeviceLog, DeviceStatus } from "../types/devices.types";

const API_BASE = import.meta.env.VITE_API_BASE_URL;
import { tokenStore } from './tokenStore';
const authHeader = () => ({ Authorization: `Bearer ${tokenStore.get()}` });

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
                `${API_BASE}/devices/${id}/toggle`,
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
