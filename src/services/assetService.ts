import axios from 'axios';
import { tokenStore } from './tokenStore';

const API_BASE = import.meta.env.VITE_API_BASE_URL;
const headers = () => ({ Authorization: `Bearer ${tokenStore.get()}` });

export interface Asset {
    id: number; assetTag: string; name: string; category: string; status: string;
    assignedTo?: number | null; assignedAt?: string | null; returnedAt?: string | null; notes?: string | null;
}
export interface AssetSummary { total: number; byStatus: Record<string, number>; byCategory: Record<string, number>; }
export interface AssetFilters { status?: string; category?: string; search?: string; }

export const assetService = {
    list: async (filters: AssetFilters = {}): Promise<Asset[]> => (await axios.get(`${API_BASE}/assets`, { headers: headers(), params: filters })).data,
    summary: async (): Promise<AssetSummary> => (await axios.get(`${API_BASE}/assets/summary`, { headers: headers() })).data,
    exportCsv: async (): Promise<Blob> => (await axios.get(`${API_BASE}/assets/export`, { headers: headers(), responseType: 'blob' })).data,
    create: async (data: { assetTag: string; name: string; category?: string; notes?: string }): Promise<Asset> =>
        (await axios.post(`${API_BASE}/assets`, data, { headers: headers() })).data,
    assign: async (assetId: number, userId: number): Promise<Asset> =>
        (await axios.post(`${API_BASE}/assets/${assetId}/assign/${userId}`, null, { headers: headers() })).data,
    returnAsset: async (assetId: number): Promise<Asset> =>
        (await axios.post(`${API_BASE}/assets/${assetId}/return`, null, { headers: headers() })).data,
};
