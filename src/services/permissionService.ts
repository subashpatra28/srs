import axios from "axios";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

export interface CurrentPermissions {
    role: string;
    permissions: string[];
}

export const permissionService = {
    getMine: async (): Promise<CurrentPermissions> => {
        const res = await axios.get(`${API_BASE}/permissions/me`, {
            headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        return res.data;
    },
};
