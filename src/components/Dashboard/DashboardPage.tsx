// src/components/dashboard/DashboardPage.tsx

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
    FiClock,
    FiCalendar,
    FiCheckCircle,
    FiAlertCircle,
    FiPlusCircle,
    FiList,
    FiTrendingUp,
    FiSun,
} from "react-icons/fi";
import { useAuth } from "../../context/useAuth";
import { dashboardService } from "../../services/dashboardService";
import { announcementService, type Announcement } from "../../services/announcementService";
import type { DashboardData } from "../../types/dashboard.types";
import StatCard from "./components/StatCard";
import LeaveBalanceCard from "./components/LeaveBalanceCard";
import AttendanceStatusBadge from "./components/AttendanceStatusBadge";
import "./DashboardPage.css";
import { userServices } from "../../services/userServices";

type OrgNode = { id: number; name: string; role: string; department?: string | null; children: OrgNode[] };
const OrgTree: React.FC<{ nodes: OrgNode[] }> = ({ nodes }) => <ul className="org-tree">
    {nodes.map((node) => <li key={node.id}>
        <div className="org-node"><strong>{node.name}</strong><span>{node.role}{node.department ? ` • ${node.department}` : ""}</span></div>
        {node.children.length > 0 && <OrgTree nodes={node.children} />}
    </li>)}
</ul>;

const getGreeting = (): string => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
};

const LEAVE_TYPE_LABEL: Record<string, string> = {
    casual: "Casual",
    sick: "Sick",
    earned: "Earned",
    unpaid: "Unpaid",
};

const DashboardPage: React.FC = () => {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [data, setData] = useState<DashboardData | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string>("");
    const [announcements, setAnnouncements] = useState<Announcement[]>([]);
    const [orgChart, setOrgChart] = useState<OrgNode[]>([]);

    useEffect(() => {
        const fetchDashboard = async (): Promise<void> => {
            try {
                setIsLoading(true);
                const [result, notices] = await Promise.all([dashboardService.getDashboard(), announcementService.list()]);
                setData(result);
                setAnnouncements(notices);
                if (user?.role !== "Employee") setOrgChart(await userServices.organizationChart() as unknown as OrgNode[]);
            } catch (err) {
                console.error("Failed to load dashboard:", err);
                setError("Unable to load dashboard data. Please try again.");
            } finally {
                setIsLoading(false);
            }
        };

        fetchDashboard();
    }, [user?.role]);

    if (isLoading) {
        return (
            <div className="dashboard-loading">
                <div className="dashboard-spinner" />
                <p>Loading your dashboard...</p>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div className="dashboard-error">
                <FiAlertCircle size={32} />
                <p>{error || "Something went wrong."}</p>
            </div>
        );
    }

    const { todayAttendance, monthSummary, leaveBalances, pendingLeaves, recentAttendance, upcomingLeaves } = data;
    const displayName = user?.name ?? data.user.name;
    const attendancePercent = Math.round(
        (monthSummary.present / monthSummary.totalWorkingDays) * 100
    );

    return (
        <div className="dashboard-page">
            {/* ===== Welcome Header ===== */}
            <div className="dashboard-welcome">
                <div>
                    <h1>
                        {getGreeting()}, {displayName.split(" ")[0]} <span className="wave">👋</span>
                    </h1>
                    <p>Here's what's happening with your attendance and leaves today.</p>
                </div>

                <div className="dashboard-quick-actions">
                    <button
                        className="btn btn-primary"
                        onClick={() => navigate("/leaves", { state: { openApplyModal: true } })}
                    >
                        <FiPlusCircle /> Apply Leave
                    </button>
                    <button
                        className="btn btn-secondary"
                        onClick={() => navigate("/attendance")}
                    >
                        <FiList /> View Attendance
                    </button>
                </div>
            </div>

            {announcements.length > 0 && <section className="dashboard-section announcements-section">
                <div className="dashboard-section-header"><h2>Announcements</h2></div>
                {announcements.slice(0, 3).map((notice) => <article className="announcement-card" key={notice.id}><h3>{notice.title}</h3><p>{notice.body}</p><small>Published {notice.publishDate}</small></article>)}
            </section>}

            {user?.role !== "Employee" && orgChart.length > 0 && <section className="dashboard-section org-chart-section" aria-labelledby="org-chart-title">
                <div className="dashboard-section-header"><h2 id="org-chart-title">Organization chart</h2><span>Scoped to your access</span></div>
                <OrgTree nodes={orgChart} />
            </section>}

            {/* ===== Quick Stats ===== */}
            <div className="dashboard-stats-grid">
                <StatCard
                    icon={<FiClock />}
                    label="Today's Status"
                    value={todayAttendance.status === "present" ? "Checked In" : "Not Checked In"}
                    subtext={
                        todayAttendance.checkInTime
                            ? `Since ${todayAttendance.checkInTime}`
                            : "No check-in yet"
                    }
                    accentColor="#10b981"
                />
                <StatCard
                    icon={<FiCalendar />}
                    label="This Month"
                    value={`${monthSummary.present}/${monthSummary.totalWorkingDays}`}
                    subtext={`${attendancePercent}% attendance`}
                    accentColor="#6366f1"
                />
                <StatCard
                    icon={<FiTrendingUp />}
                    label="Half Days"
                    value={monthSummary.halfDay}
                    subtext="This month"
                    accentColor="#f59e0b"
                />
                <StatCard
                    icon={<FiSun />}
                    label="On Leave"
                    value={monthSummary.onLeave}
                    subtext="This month"
                    accentColor="#ec4899"
                />
            </div>

            <div className="dashboard-columns">
                {/* ===== Left Column ===== */}
                <div className="dashboard-col-main">
                    {/* Leave Balance Summary */}
                    <section className="dashboard-section">
                        <div className="dashboard-section-header">
                            <h2>Leave Balance</h2>
                        </div>
                        <div className="leave-balance-grid">
                            {leaveBalances.map((balance) => (
                                <LeaveBalanceCard key={balance.type} balance={balance} />
                            ))}
                        </div>
                    </section>

                    {/* Recent Attendance Table */}
                    <section className="dashboard-section">
                        <div className="dashboard-section-header">
                            <h2>Recent Attendance</h2>
                            <button className="section-link" onClick={() => navigate("/attendance")}>
                                View all →
                            </button>
                        </div>

                        <div className="attendance-table-wrapper">
                            <table className="attendance-table">
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Status</th>
                                        <th>Check In</th>
                                        <th>Check Out</th>
                                        <th>Hours</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentAttendance.map((record) => (
                                        <tr key={record.id}>
                                            <td>
                                                <span className="att-date">{record.date}</span>
                                                <span className="att-day">{record.day}</span>
                                            </td>
                                            <td>
                                                <AttendanceStatusBadge status={record.status} />
                                            </td>
                                            <td>{record.checkIn ?? "—"}</td>
                                            <td>{record.checkOut ?? "—"}</td>
                                            <td>{record.workingHours ?? "—"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </div>

                {/* ===== Right Column (Sidebar widgets) ===== */}
                <div className="dashboard-col-side">
                    {/* Pending Leave Applications */}
                    <section className="dashboard-section">
                        <div className="dashboard-section-header">
                            <h2>Pending Approvals</h2>
                            {pendingLeaves.length > 0 && (
                                <span className="pending-count-badge">{pendingLeaves.length}</span>
                            )}
                        </div>

                        {pendingLeaves.length === 0 ? (
                            <div className="empty-state">
                                <FiCheckCircle />
                                <p>No pending leave applications</p>
                            </div>
                        ) : (
                            <div className="pending-leave-list">
                                {pendingLeaves.map((leave) => (
                                    <div key={leave.id} className="pending-leave-item">
                                        <div className="pending-leave-top">
                                            <span className={`leave-type-chip chip-${leave.leaveType}`}>
                                                {LEAVE_TYPE_LABEL[leave.leaveType]}
                                            </span>
                                            <span className="pending-status">Pending</span>
                                        </div>
                                        <p className="pending-leave-dates">
                                            {leave.fromDate} → {leave.toDate}{" "}
                                            <span className="pending-leave-days">({leave.days}d)</span>
                                        </p>
                                        <p className="pending-leave-reason">{leave.reason}</p>
                                        <span className="pending-applied-on">Applied on {leave.appliedOn}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    {/* Upcoming Leaves */}
                    <section className="dashboard-section">
                        <div className="dashboard-section-header">
                            <h2>Upcoming Leaves</h2>
                        </div>

                        {upcomingLeaves.length === 0 ? (
                            <div className="empty-state">
                                <FiCalendar />
                                <p>No upcoming leaves scheduled</p>
                            </div>
                        ) : (
                            <div className="upcoming-leave-list">
                                {upcomingLeaves.map((leave) => (
                                    <div key={leave.id} className="upcoming-leave-item">
                                        <div className={`upcoming-leave-icon chip-${leave.leaveType}`}>
                                            <FiCalendar />
                                        </div>
                                        <div>
                                            <p className="upcoming-leave-type">
                                                {LEAVE_TYPE_LABEL[leave.leaveType]} Leave
                                            </p>
                                            <p className="upcoming-leave-dates">
                                                {leave.fromDate} → {leave.toDate} · {leave.days} days
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
};

export default DashboardPage;
