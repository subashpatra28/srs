import axios from 'axios';
import type { UserDocument } from '../types/documents.types';
export interface ExpiringDocument { id: number; userId: number; employeeId: string; documentName: string; expiresAt: string; }

const API_BASE = import.meta.env.VITE_API_BASE_URL;
import { tokenStore } from './tokenStore';
const authHeader = () => ({ Authorization: `Bearer ${tokenStore.get()}` });

export const documentService = {
    expiring: async (days = 30): Promise<ExpiringDocument[]> => (await axios.get(`${API_BASE}/users/documents/expiring`, { headers: authHeader(), params: { days } })).data,
    list: async (userId: string): Promise<UserDocument[]> => {
        const response = await axios.get(`${API_BASE}/users/${userId}/documents`, { headers: authHeader() });
        return response.data;
    },
    upload: async (userId: string, file: File, expiryDate?: string): Promise<UserDocument> => {
        const form = new FormData();
        form.append('file', file);
        if (expiryDate) form.append('expiryDate', expiryDate);
        const response = await axios.post(`${API_BASE}/users/${userId}/documents`, form, { headers: authHeader() });
        return response.data;
    },
    download: async (userId: string, documentId: number, name: string): Promise<void> => {
        const response = await axios.get(`${API_BASE}/users/${userId}/documents/${documentId}/download`, {
            headers: authHeader(), responseType: 'blob',
        });
        const url = window.URL.createObjectURL(response.data);
        const link = document.createElement('a');
        link.href = url;
        link.download = name;
        link.click();
        window.URL.revokeObjectURL(url);
    },
    remove: async (userId: string, documentId: number): Promise<void> => {
        await axios.delete(`${API_BASE}/users/${userId}/documents/${documentId}`, { headers: authHeader() });
    },
};
