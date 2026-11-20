// // src/services/dashboardService.ts

// import type { DashboardData } from "../types/dashboard.types";

// // ==========================================
// // DUMMY DASHBOARD SERVICE
// // Replace with actual API calls later
// // Example: axios.get('/api/dashboard/summary')
// // ==========================================

// const simulateDelay = (ms: number = 600): Promise<void> =>
//     new Promise((resolve) => setTimeout(resolve, ms));

// const getDummyDashboardData = (): DashboardData => {
//     const today = new Date();
//     const formatDate = (d: Date): string =>
//         d.toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" });
//     const formatDay = (d: Date): string =>
//         d.toLocaleDateString("en-US", { weekday: "short" });

//     // Generate last 7 days of attendance
//     const recentAttendance = Array.from({ length: 7 }).map((_, i) => {
//         const date = new Date(today);
//         date.setDate(today.getDate() - i);
//         const dayIndex = date.getDay();
//         const isWeekend = dayIndex === 0 || dayIndex === 6;

//         let status: DashboardData["recentAttendance"][number]["status"] = "present";
//         let checkIn: string | null = "09:12 AM";
//         let checkOut: string | null = "06:05 PM";
//         let workingHours: string | null = "8h 53m";

//         if (isWeekend) {
//             status = "weekend";
//             checkIn = null;
//             checkOut = null;
//             workingHours = null;
//         } else if (i === 2) {
//             status = "on-leave";
//             checkIn = null;
//             checkOut = null;
//             workingHours = null;
//         } else if (i === 4) {
//             status = "half-day";
//             checkIn = "09:30 AM";
//             checkOut = "01:30 PM";
//             workingHours = "4h 00m";
//         }

//         return {
//             id: `att-${i}`,
//             date: formatDate(date),
//             day: formatDay(date),
//             status,
//             checkIn,
//             checkOut,
//             workingHours,
//         };
//     });

//     return {
//         user: {
//             id: 1,
//             name: "Alex Morgan",
//             role: "Project Manager",
//             avatar: "AM",
//         },
//         todayAttendance: {
//             status: "present",
//             checkInTime: "09:14 AM",
//             checkOutTime: null,
//             workingHours: "In Progress",
//         },
//         monthSummary: {
//             present: 18,
//             absent: 1,
//             halfDay: 2,
//             onLeave: 2,
//             totalWorkingDays: 23,
//         },
//         leaveBalances: [
//             { type: "casual", label: "Casual Leave", used: 4, total: 12, color: "#6366f1" },
//             { type: "sick", label: "Sick Leave", used: 2, total: 10, color: "#ef4444" },
//             { type: "earned", label: "Earned Leave", used: 6, total: 15, color: "#10b981" },
//             { type: "unpaid", label: "Unpaid Leave", used: 0, total: 0, color: "#f59e0b" },
//         ],
//         pendingLeaves: [
//             {
//                 id: "lv-001",
//                 leaveType: "casual",
//                 fromDate: "12 Nov 2025",
//                 toDate: "13 Nov 2025",
//                 days: 2,
//                 reason: "Personal work",
//                 status: "pending",
//                 appliedOn: "05 Nov 2025",
//             },
//         ],
//         recentAttendance,
//         upcomingLeaves: [
//             {
//                 id: "up-001",
//                 leaveType: "earned",
//                 fromDate: "20 Nov 2025",
//                 toDate: "22 Nov 2025",
//                 days: 3,
//             },
//         ],
//     };
// };

// export const dashboardService = {
//     /**
//      * Get dashboard summary data
//      * TODO: Replace with actual API call
//      * GET /api/dashboard/summary
//      */
//     getDashboardData: async (): Promise<DashboardData> => {
//         await simulateDelay();
//         return getDummyDashboardData();
//     },
// };
import axios from "axios";
import type { DashboardData } from "../types/dashboard.types";
import { tokenStore } from './tokenStore';

const API_BASE = import.meta.env.VITE_API_BASE_URL;

export const dashboardService = {
    getDashboard: async (): Promise<DashboardData> => {
        const res = await axios.get(`${API_BASE}/dashboard`, {
            headers: { Authorization: `Bearer ${tokenStore.get()}` },
        });
        return res.data;
    },
};
