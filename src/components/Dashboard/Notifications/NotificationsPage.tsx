// src/components/Dashboard/Notifications/NotificationsPage.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationService } from '../../../services/notificationService';
import { Notification, NotificationFilters, NotificationType, NotificationPriority } from '../../../types/notifications.types';
import './NotificationsPage.css';

export const NotificationsPage: React.FC = () => {
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState<NotificationFilters>({
        type: 'All',
        priority: 'All',
        status: 'All',
    });
    const [selectedNotifications, setSelectedNotifications] = useState<Set<string>>(new Set());

    // ✅ FIX: Define async function INSIDE useEffect
    useEffect(() => {
        const loadNotifications = async () => {
            setLoading(true);
            try {
                const data = await notificationService.getNotifications(filters);
                setNotifications(data.notifications);
            } catch (error) {
                console.error('Error loading notifications:', error);
            } finally {
                setLoading(false);
            }
        };

        loadNotifications();
    }, [filters]);

    const handleMarkAsRead = async (id: string) => {
        try {
            await notificationService.markAsRead(id);
            setNotifications(notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
        } catch (error) {
            console.error('Error marking as read:', error);
        }
    };

    const handleMarkAllAsRead = async () => {
        try {
            await notificationService.markAllAsRead();
            setNotifications(notifications.map((n) => ({ ...n, isRead: true })));
        } catch (error) {
            console.error('Error marking all as read:', error);
        }
    };

    const handleDelete = async (id: string) => {
        if (window.confirm('Delete this notification?')) {
            try {
                await notificationService.deleteNotification(id);
                setNotifications(notifications.filter((n) => n.id !== id));
            } catch (error) {
                console.error('Error deleting:', error);
            }
        }
    };

    const handleBulkDelete = async () => {
        if (window.confirm(`Delete ${selectedNotifications.size} selected notifications?`)) {
            try {
                for (const id of selectedNotifications) {
                    await notificationService.deleteNotification(id);
                }
                setNotifications(notifications.filter((n) => !selectedNotifications.has(n.id)));
                setSelectedNotifications(new Set());
            } catch (error) {
                console.error('Error bulk deleting:', error);
            }
        }
    };

    const toggleSelect = (id: string) => {
        const newSet = new Set(selectedNotifications);
        if (newSet.has(id)) {
            newSet.delete(id);
        } else {
            newSet.add(id);
        }
        setSelectedNotifications(newSet);
    };

    // ✅ FIX: Remove unused function
    // const toggleSelectAll - REMOVED since not used

    const getNotificationIcon = (type: NotificationType) => {
        const icons: Record<NotificationType, string> = {
            leave: '🏖️',
            attendance: '📊',
            system: '⚙️',
            approval: '✅',
            alert: '⚠️',
        };
        return icons[type] || '📬';
    };

    const getPriorityColor = (priority: NotificationPriority) => {
        const colors: Record<NotificationPriority, string> = {
            low: 'var(--text-muted)',
            medium: 'var(--info-color)',
            high: 'var(--warning-color)',
            urgent: 'var(--danger-color)',
        };
        return colors[priority] || 'var(--text-secondary)';
    };

    const unreadCount = notifications.filter((n) => !n.isRead).length;

    if (loading) {
        return <div className="loading-state">Loading notifications...</div>;
    }

    return (
        <div className="notifications-container">
            <div className="page-header">
                <h2>Notifications {unreadCount > 0 && <span className="unread-badge">{unreadCount}</span>}</h2>
                <div className="header-actions">
                    {selectedNotifications.size > 0 && (
                        <button className="btn-danger" onClick={handleBulkDelete}>
                            Delete Selected ({selectedNotifications.size})
                        </button>
                    )}
                    {unreadCount > 0 && (
                        <button className="btn-secondary" onClick={handleMarkAllAsRead}>
                            Mark All as Read
                        </button>
                    )}
                </div>
            </div>

            {/* Filters */}
            <div className="filters-section">
                <div className="filter-group">
                    <label>Type</label>
                    <select
                        value={filters.type || 'All'}
                        onChange={(e) => setFilters({ ...filters, type: e.target.value as NotificationType | 'All' })}
                    >
                        <option value="All">All Types</option>
                        <option value="leave">Leave</option>
                        <option value="attendance">Attendance</option>
                        <option value="system">System</option>
                        <option value="approval">Approval</option>
                        <option value="alert">Alert</option>
                    </select>
                </div>

                <div className="filter-group">
                    <label>Priority</label>
                    <select
                        value={filters.priority || 'All'}
                        onChange={(e) => setFilters({ ...filters, priority: e.target.value as NotificationPriority | 'All' })}
                    >
                        <option value="All">All Priorities</option>
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                    </select>
                </div>

                <div className="filter-group">
                    <label>Status</label>
                    <select
                        value={filters.status || 'All'}
                        onChange={(e) => setFilters({ ...filters, status: e.target.value as 'All' | 'Read' | 'Unread' })}
                    >
                        <option value="All">All</option>
                        <option value="Read">Read</option>
                        <option value="Unread">Unread</option>
                    </select>
                </div>
            </div>

            {/* Notifications List */}
            <div className="notifications-list">
                {notifications.length > 0 ? (
                    notifications.map((notification) => (
                        <div
                            key={notification.id}
                            className={`notification-card ${!notification.isRead ? 'unread' : ''} ${selectedNotifications.has(notification.id) ? 'selected' : ''
                                }`}
                        >
                            <div className="notification-checkbox">
                                <input
                                    type="checkbox"
                                    checked={selectedNotifications.has(notification.id)}
                                    onChange={() => toggleSelect(notification.id)}
                                />
                            </div>

                            <div className="notification-icon">{getNotificationIcon(notification.type)}</div>

                            <div className="notification-content" onClick={() => notification.actionUrl && navigate(notification.actionUrl)}>
                                <div className="notification-header">
                                    <h4>{notification.title}</h4>
                                    <span
                                        className="priority-badge"
                                        style={{ backgroundColor: getPriorityColor(notification.priority) }}
                                    >
                                        {notification.priority}
                                    </span>
                                </div>
                                <p>{notification.message}</p>
                                <div className="notification-meta">
                                    <span className="notification-type">{notification.type}</span>
                                    <span className="notification-time">{notification.createdAt}</span>
                                </div>
                            </div>

                            <div className="notification-actions">
                                {!notification.isRead && (
                                    <button
                                        className="btn-icon btn-mark-read"
                                        onClick={() => handleMarkAsRead(notification.id)}
                                        title="Mark as Read"
                                    >
                                        ✓
                                    </button>
                                )}
                                <button
                                    className="btn-icon btn-delete"
                                    onClick={() => handleDelete(notification.id)}
                                    title="Delete"
                                >
                                    🗑️
                                </button>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="empty-state">
                        <div className="empty-icon">📭</div>
                        <h3>No Notifications</h3>
                        <p>You're all caught up!</p>
                    </div>
                )}
            </div>
        </div>
    );
};