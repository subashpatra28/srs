import axios from 'axios';
import type { UserDocument } from '../types/documents.types';

const API_BASE = import.meta.env.VITE_API_BASE_URL;
const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

export const documentService = {
    list: async (userId: string): Promise<UserDocument[]> => {
        const response = await axios.get(`${API_BASE}/users/${userId}/documents`, { headers: authHeader() });
        return response.data;
    },
    upload: async (userId: string, file: File): Promise<UserDocument> => {
        const form = new FormData();
        form.append('file', file);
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
