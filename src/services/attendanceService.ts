import axios from "axios";
import type { AttendanceRecord, AttendanceFilter, ReportData } from "../types/attendance.types";

const API_BASE = import.meta.env.VITE_API_BASE_URL;
import { tokenStore } from './tokenStore';
const authHeader = () => ({ Authorization: `Bearer ${tokenStore.get()}` });

export const attendanceService = {
    getMyAttendance: async (filter?: Partial<AttendanceFilter>): Promise<AttendanceRecord[]> => {
        const res = await axios.get(`${API_BASE}/attendance/me`, { headers: authHeader(), params: filter });
        return res.data;
    },
    getTeamAttendance: async (filter: AttendanceFilter): Promise<AttendanceRecord[]> => {
        const res = await axios.get(`${API_BASE}/attendance/team`, { headers: authHeader(), params: filter });
        return res.data;
    },
    getReports: async (filter: AttendanceFilter): Promise<ReportData> => {
        const res = await axios.get(`${API_BASE}/attendance/reports`, { headers: authHeader(), params: filter });
        return res.data;
    },
    correctAttendance: async (id: number, data: {
        checkIn?: string;
        checkOut?: string;
        status: string;
        remarks?: string;
    }): Promise<AttendanceRecord> => {
        const res = await axios.put(`${API_BASE}/attendance/${id}/correct`, data, { headers: authHeader() });
        return res.data;
    },
    requestRegularization: async (data: { date: string; checkIn?: string; checkOut?: string; reason: string }) => {
        const res = await axios.post(`${API_BASE}/attendance/regularization`, data, { headers: authHeader() });
        return res.data;
    },
    myRegularizations: async () => {
        const res = await axios.get(`${API_BASE}/attendance/regularization/me`, { headers: authHeader() });
        return res.data;
    },
    reviewRegularization: async (id: number, decision: 'Approved' | 'Rejected', note?: string) => {
        const res = await axios.post(`${API_BASE}/attendance/regularization/${id}/review`, { decision, note }, { headers: authHeader() });
        return res.data;
    },
    importReport: async (file: File): Promise<{
        message: string;
        usersCreated: number;
        recordsCreated: number;
        recordsUpdated: number;
        skippedNoUserMatch: string[];
        skippedEmptyStatus: number;
        skippedUnknownStatus: Array<{ employeeId: string; day: number; value: string }>;
        invalidTimeValues: Array<{ employeeId: string; day: number; field: string }>;
        overtimeRecords: number;
    }> => {
        const formData = new FormData();
        formData.append("file", file);
        const res = await axios.post(`${API_BASE}/attendance/import`, formData, {
            headers: { ...authHeader(), "Content-Type": "multipart/form-data" },
        });
        return res.data;
    },
};
