import axios from 'axios';
import { tokenStore } from './tokenStore';

export interface Announcement { id: number; title: string; body: string; audience: string; publishDate: string; expiresAt?: string | null; }
const API_BASE = import.meta.env.VITE_API_BASE_URL;

export const announcementService = {
    list: async (): Promise<Announcement[]> => (await axios.get(`${API_BASE}/announcements`, { headers: { Authorization: `Bearer ${tokenStore.get()}` } })).data,
};
