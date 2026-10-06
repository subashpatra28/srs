// import type { AttendanceRecord, AttendanceFilter, ReportData, AttendanceSummary, AttendanceStatus } from "../types/attendance.types";

// const simulateDelay = (ms: number = 600): Promise<void> =>
//     new Promise((resolve) => setTimeout(resolve, ms));

// const generateDummyAttendance = (count: number, includeEmployeeName: boolean = false): AttendanceRecord[] => {
//     const today = new Date();
//     const statuses: AttendanceStatus[] = ['present', 'present', 'present', 'late', 'half-day', 'on-leave', 'absent'];

//     return Array.from({ length: count }).map((_, i) => {
//         const date = new Date(today);
//         date.setDate(today.getDate() - i);
//         const dayIndex = date.getDay();
//         const isWeekend = dayIndex === 0 || dayIndex === 6;

//         const status: AttendanceStatus = isWeekend ? 'weekend' : statuses[Math.floor(Math.random() * statuses.length)];
//         let checkIn: string | null = isWeekend ? null : '09:15 AM';
//         let checkOut: string | null = isWeekend ? null : '06:05 PM';
//         let workingHours: string | null = isWeekend ? null : '8h 50m';

//         if (status === 'late') {
//             checkIn = '09:45 AM';
//             workingHours = '8h 20m';
//         } else if (status === 'half-day') {
//             checkOut = '01:30 PM';
//             workingHours = '4h 15m';
//         } else if (status === 'on-leave' || status === 'absent') {
//             checkIn = null;
//             checkOut = null;
//             workingHours = null;
//         }

//         return {
//             id: `att-${i}`,
//             employeeId: includeEmployeeName ? `EMP${100 + Math.floor(i / 5)}` : 'EMP001',
//             employeeName: includeEmployeeName ?
//                 ['John Doe', 'Jane Smith', 'Mike Johnson', 'Sarah Wilson'][Math.floor(i / 5) % 4] : undefined,
//             date: date.toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" }),
//             day: date.toLocaleDateString("en-US", { weekday: "short" }),
//             checkIn,
//             checkOut,
//             workingHours,
//             status,
//             remarks: status === 'late' ? 'Traffic delay' : status === 'on-leave' ? 'Approved leave' : '',
//         };
//     });
// };

// // ✅ NEW: Helper function to filter attendance records
// const filterAttendanceRecords = (
//     records: AttendanceRecord[],
//     filters: AttendanceFilter
// ): AttendanceRecord[] => {
//     return records.filter((record) => {
//         // Filter by date range
//         if (filters.fromDate) {
//             const recordDate = new Date(record.date);
//             const fromDate = new Date(filters.fromDate);
//             if (recordDate < fromDate) return false;
//         }

//         if (filters.toDate) {
//             const recordDate = new Date(record.date);
//             const toDate = new Date(filters.toDate);
//             if (recordDate > toDate) return false;
//         }

//         // Filter by employee ID
//         if (filters.employeeId && record.employeeId !== filters.employeeId) {
//             return false;
//         }

//         // Filter by status
//         if (filters.status && record.status !== filters.status) {
//             return false;
//         }

//         return true;
//     });
// };

// export const attendanceService = {
//     getMyAttendance: async (filters: AttendanceFilter): Promise<AttendanceRecord[]> => {
//         await simulateDelay();
//         const allRecords = generateDummyAttendance(30, false);
//         // ✅ FIXED: Now filters is actually used
//         return filterAttendanceRecords(allRecords, filters);
//     },

//     getTeamAttendance: async (filters: AttendanceFilter): Promise<AttendanceRecord[]> => {
//         await simulateDelay();
//         const allRecords = generateDummyAttendance(50, true);
//         // ✅ FIXED: Now filters is actually used
//         return filterAttendanceRecords(allRecords, filters);
//     },

//     getReportData: async (filters: AttendanceFilter): Promise<ReportData> => {
//         await simulateDelay();

//         const allRecords = generateDummyAttendance(30, false);
//         // ✅ FIXED: Now filters is actually used
//         const filteredRecords = filterAttendanceRecords(allRecords, filters);

//         // Calculate summary from filtered data
//         const summary: AttendanceSummary = {
//             totalDays: filteredRecords.length,
//             presentDays: filteredRecords.filter(r => r.status === 'present').length,
//             absentDays: filteredRecords.filter(r => r.status === 'absent').length,
//             lateDays: filteredRecords.filter(r => r.status === 'late').length,
//             halfDays: filteredRecords.filter(r => r.status === 'half-day').length,
//             leaveDays: filteredRecords.filter(r => r.status === 'on-leave').length,
//             averageHours: '8h 15m',
//         };

//         // Generate chart data from filtered records
//         const chartData = [
//             { name: 'Present', value: summary.presentDays, color: '#10b981' },
//             { name: 'Absent', value: summary.absentDays, color: '#ef4444' },
//             { name: 'Late', value: summary.lateDays, color: '#f59e0b' },
//             { name: 'Half Day', value: summary.halfDays, color: '#3b82f6' },
//             { name: 'On Leave', value: summary.leaveDays, color: '#8b5cf6' },
//         ];

//         return {
//             summary,
//             chartData,
//             records: filteredRecords,
//         };
//     },

//     exportData: (format: 'csv' | 'pdf', data: AttendanceRecord[]): void => {
//         console.log(`Exporting ${format} with ${data.length} records`);
//         // TODO: Implement actual export using react-csv or jspdf
//         alert(`${format.toUpperCase()} export initiated for ${data.length} records`);
//     },
// };
import axios from "axios";
import type { AttendanceRecord, AttendanceFilter, ReportData } from "../types/attendance.types";

const API_BASE = import.meta.env.VITE_API_BASE_URL;
const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem("token")}` });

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
};