import axios from 'axios';
import { tokenStore } from './tokenStore';

const API_BASE = import.meta.env.VITE_API_BASE_URL;
const authHeader = () => ({ Authorization: `Bearer ${tokenStore.get()}` });

export interface Shift {
    id: number;
    name: string;
    startTime: string;
    endTime: string;
    graceMinutes: number;
    isActive: boolean;
}

export const shiftService = {
    list: async (): Promise<Shift[]> => (await axios.get(`${API_BASE}/shifts`, { headers: authHeader() })).data,
    create: async (data: Omit<Shift, 'id' | 'isActive'>): Promise<Shift> =>
        (await axios.post(`${API_BASE}/shifts`, data, { headers: authHeader() })).data,
    assignments: async (userId?: number): Promise<Array<Record<string, unknown>>> =>
        (await axios.get(`${API_BASE}/shifts/assignments`, { headers: authHeader(), params: userId ? { user_id: userId } : undefined })).data,
    assign: async (shiftId: number, userId: number, effectiveFrom: string, effectiveTo?: string) =>
        (await axios.post(`${API_BASE}/shifts/${shiftId}/assign/${userId}`, { effectiveFrom, effectiveTo }, { headers: authHeader() })).data,
};
