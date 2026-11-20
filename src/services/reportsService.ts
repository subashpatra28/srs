import axios from "axios";
import type {
    AttendanceSummary,
    MonthlyOverview,
    DepartmentStats,
    LeaveReport,
    DepartmentComparison,
    ReportFilters,
    ReportType,
    TimeRange,
    ChartData,
    EmployeeReport,
} from "../types/reports.types";

const API_BASE = import.meta.env.VITE_API_BASE_URL;
import { tokenStore } from './tokenStore';
const authHeader = () => ({ Authorization: `Bearer ${tokenStore.get()}` });

export const reportsService = {
    // ✅ Get attendance summary
    getAttendanceSummary: async (): Promise<AttendanceSummary> => {
        try {
            const res = await axios.get(`${API_BASE}/reports/attendance-summary`, {
                headers: authHeader(),
            });
            return res.data;
        } catch (error) {
            console.error('Failed to fetch attendance summary:', error);
            throw error;
        }
    },

    // ✅ NEW: Get monthly overview
    getMonthlyOverview: async (): Promise<MonthlyOverview> => {
        const summary = await reportsService.getAttendanceSummary();
        return {
            totalWorkingDays: summary.totalEmployees,
            averageAttendance: summary.attendanceRate,
            totalLeaves: summary.onLeave,
            totalLateArrivals: summary.lateToday,
            totalEarlyDepartures: 0,
            overtimeHours: 0,
        };
    },

    // ✅ Get department statistics
    getDepartmentStats: async (): Promise<DepartmentStats[]> => {
        try {
            const res = await axios.get(`${API_BASE}/reports/departments`, {
                headers: authHeader(),
            });
            return res.data;
        } catch (error) {
            console.error('Failed to fetch department stats:', error);
            throw error;
        }
    },

    // ✅ Get list of departments
    getDepartments: async (): Promise<string[]> => {
        try {
            const res = await axios.get(`${API_BASE}/departments`, {
                headers: authHeader(),
            });
            return res.data.map((department: { name: string }) => department.name);
        } catch (error) {
            console.error('Failed to fetch departments:', error);
            // Fallback: extract from department stats
            try {
                const stats = await reportsService.getDepartmentStats();
                return stats.map((s) => s.department);
            } catch {
                return [];
            }
        }
    },

    // ✅ Get department comparison data
    getDepartmentComparison: async (): Promise<DepartmentComparison[]> => {
        try {
            const stats = await reportsService.getDepartmentStats();
            return stats.map((stat) => ({
                department: stat.department,
                attendanceRate: stat.attendanceRate,
            } as DepartmentComparison));
        } catch (error) {
            console.error('Failed to fetch department comparison:', error);
            throw error;
        }
    },

    // ✅ Get leave report
    getLeaveReport: async (): Promise<LeaveReport> => {
        try {
            const res = await axios.get(`${API_BASE}/reports/leave-report`, {
                headers: authHeader(),
            });
            return res.data;
        } catch (error) {
            console.error('Failed to fetch leave report:', error);
            throw error;
        }
    },

    // ✅ NEW: Get attendance chart data
    getAttendanceChart: async (timeRange: TimeRange): Promise<ChartData[]> => {
        const res = await axios.get(`${API_BASE}/reports/attendance-chart`, { headers: authHeader(), params: { timeRange } });
        return res.data;
    },

    // ✅ NEW: Get leave chart data
    getLeaveChart: async (timeRange: TimeRange): Promise<ChartData[]> => {
        const res = await axios.get(`${API_BASE}/reports/leave-chart`, { headers: authHeader(), params: { timeRange } });
        return res.data;
    },

    // ✅ NEW: Get employee report
    getEmployeeReport: async (department?: string): Promise<EmployeeReport[]> => {
        const res = await axios.get(`${API_BASE}/reports/employee-report`, { headers: authHeader(), params: department ? { department } : undefined });
        return res.data;
    },

    // ✅ FIXED: Export report with proper signature
    exportReport: async (
        type: ReportType,
        filters: Omit<ReportFilters, 'type'>,
        format: "csv" | "xlsx" | "pdf" = "pdf"
    ): Promise<{ success: boolean; url?: string; message?: string }> => {
        try {
            // Build params object
            const params = {
                format,
                reportType: type,
                timeRange: filters.timeRange,
                ...(filters.department && { department: filters.department }),
                ...(filters.startDate && { startDate: filters.startDate }),
                ...(filters.endDate && { endDate: filters.endDate }),
            };

            void type;
            const response = await axios.get(`${API_BASE}/reports/export`, {
                headers: authHeader(),
                params,
                responseType: 'blob',
            });

            if (format === 'pdf' || format === 'csv' || format === 'xlsx') {
                // Handle blob response (file download)
                const url = window.URL.createObjectURL(new Blob([response.data]));
                const link = document.createElement('a');
                link.href = url;
                link.setAttribute(
                    'download',
                    `${type}-report-${new Date().toISOString().split('T')[0]}.${
                    format
                    }`
                );
                document.body.appendChild(link);
                link.click();
                link.parentNode?.removeChild(link);
                window.URL.revokeObjectURL(url);

                return { success: true };
            }

            return response.data;
        } catch (error) {
            console.error('Failed to export report:', error);
            const errorMessage = error instanceof Error ? error.message : 'Failed to export report';
            return { success: false, message: errorMessage };
        }
    },

    // ✅ Alternative: Simpler export method for backward compatibility
    exportReportSimple: async (format: "csv" | "xlsx" | "pdf" = "pdf") => {
        try {
            const res = await axios.get(`${API_BASE}/reports/export`, {
                headers: authHeader(),
                params: { format },
                responseType: "blob",
            });
            return res.data;
        } catch (error) {
            console.error('Failed to export report:', error);
            throw error;
        }
    },
};
