// src/components/Layout/Header/Header.tsx

import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    FiMenu, FiBell, FiMoon, FiSun,
    FiSettings, FiUser, FiLogOut, FiChevronDown, FiCheck
} from 'react-icons/fi';
import { notificationService } from '../../../services/notificationService';
import { Notification, NotificationType } from '../../../types/notifications.types';
import { useAuth } from '../../../context/useAuth';
import './Header.css';

interface HeaderProps {
    toggleSidebar: () => void;
    toggleMobileSidebar: () => void;
    theme: 'light' | 'dark';
    toggleTheme: () => void;
}

const Header = ({ toggleSidebar, toggleMobileSidebar, theme, toggleTheme }: HeaderProps) => {
    const [showNotifications, setShowNotifications] = useState(false);
    const [showProfile, setShowProfile] = useState(false);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState<number>(0);
    const [loading, setLoading] = useState(false);

    const notifRef = useRef<HTMLDivElement>(null);
    const profileRef = useRef<HTMLDivElement>(null);
    const { user,logout } = useAuth();
    const navigate = useNavigate();
    useEffect(() => {
        const loadNotifications = async () => {
            setLoading(true);
            try {
                const [notifData, summary] = await Promise.all([
                    notificationService.list({ status: 'Unread' }),
                    notificationService.getSummary(),
                ]);
                setNotifications(notifData.slice(0, 5));
                setUnreadCount(summary.unread);
            } catch (error) {
                console.error('Error loading notifications:', error);
            } finally {
                setLoading(false);
            }
        };

        loadNotifications();
        const interval = setInterval(loadNotifications, 30000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
                setShowNotifications(false);
            }
            if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
                setShowProfile(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleLogout = async (): Promise<void> => {
        setShowProfile(false);
        await logout();
        navigate('/login', { replace: true });
    };

    const goToProfile = () => {
        setShowProfile(false);
        navigate('/profile');
    };

    const goToSettings = () => {
        setShowProfile(false);
        navigate('/settings/system');
    };

    const goToNotifications = () => {
        setShowNotifications(false);
        navigate('/notifications');
    };

    const handleMarkAllRead = async () => {
        try {
            await notificationService.markAllRead();
            setUnreadCount(0);
            setNotifications([]);
        } catch (error) {
            console.error('Error marking all as read:', error);
        }
    };

    const getNotificationColor = (type: NotificationType): string => {
        const colors: Record<NotificationType, string> = {
            leave: '#10b981',
            attendance: '#3b82f6',
            system: '#6b7280',
            approval: '#f59e0b',
            alert: '#ef4444',
        };
        return colors[type] || '#6366f1';
    };
    if (!user) {
        return (
            <header className="header">
                <div className="header-left">
                    <button className="icon-btn desktop-toggle" onClick={toggleSidebar} aria-label="Toggle sidebar">
                        <FiMenu />
                    </button>
                    <button className="icon-btn mobile-toggle" onClick={toggleMobileSidebar} aria-label="Open navigation">
                        <FiMenu />
                    </button>
                    <div className="logo-section">
                        <div className="logo-icon-small">SRS</div>
                        <span className="app-name">SRS System</span>
                    </div>
                </div>
                <div className="header-right">
                    <button className="icon-btn theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}>
                        {theme === 'light' ? <FiMoon /> : <FiSun />}
                    </button>
                </div>
            </header>
        );
    }
    return (
        <header className="header">
            <div className="header-left">
                <button className="icon-btn desktop-toggle" onClick={toggleSidebar} aria-label="Toggle sidebar">
                    <FiMenu />
                </button>
                <button className="icon-btn mobile-toggle" onClick={toggleMobileSidebar} aria-label="Open navigation">
                    <FiMenu />
                </button>

                {/* ✅ Logo & App Name */}
                <div className="logo-section">
                    <div className="logo-icon-small">SRS</div>
                    <span className="app-name">SRS System</span>
                </div>
            </div>

            <div className="header-right">
                <button className="icon-btn theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}>
                    {theme === 'light' ? <FiMoon /> : <FiSun />}
                </button>

                {/* Notifications */}
                <div className="dropdown-wrapper" ref={notifRef}>
                    <button
                        className="icon-btn notification-bell"
                        onClick={() => setShowNotifications(!showNotifications)}
                        title="Notifications"
                        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
                        aria-expanded={showNotifications}
                    >
                        <FiBell />
                        {unreadCount > 0 && (
                            <span className="notif-dot">{unreadCount > 9 ? '9+' : unreadCount}</span>
                        )}
                    </button>

                    {showNotifications && (
                        <div className="dropdown-panel notif-panel">
                            <div className="dropdown-header">
                                <h4>Notifications</h4>
                                {unreadCount > 0 && (
                                    <span className="mark-read" onClick={handleMarkAllRead}>
                                        <FiCheck /> Mark all read
                                    </span>
                                )}
                            </div>

                            <div className="notif-list">
                                {loading ? (
                                    <div className="notif-loading">Loading...</div>
                                ) : notifications.length > 0 ? (
                                    notifications.map(n => (
                                        <div
                                            key={n.id}
                                            className={`notif-item ${!n.isRead ? 'unread' : ''}`}
                                            onClick={() => n.actionUrl && navigate(n.actionUrl)}
                                        >
                                            <span
                                                className="notif-icon-dot"
                                                style={{ backgroundColor: getNotificationColor(n.type) }}
                                            />
                                            <div className="notif-content">
                                                <p className="notif-title">{n.title}</p>
                                                <p className="notif-message">{n.message}</p>
                                                <span className="notif-time">{n.createdAt}</span>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="notif-empty">
                                        <span className="empty-icon">📭</span>
                                        <p>No new notifications</p>
                                    </div>
                                )}
                            </div>

                            <div className="dropdown-footer" onClick={goToNotifications}>
                                View all notifications
                            </div>
                        </div>
                    )}
                </div>

                {/* Profile */}
                <div className="dropdown-wrapper" ref={profileRef}>
                    <button className="profile-trigger" onClick={() => setShowProfile(!showProfile)} aria-expanded={showProfile} aria-label="Open profile menu">
                        {/* <div className="avatar">{user.avatar}</div> */}
                        <div className="profile-info">
                            <span className="profile-name">{user.name}</span>
                            <span className="profile-role">{user.role}</span>
                        </div>
                        <FiChevronDown className={`chevron ${showProfile ? 'rotated' : ''}`} />
                    </button>

                    {showProfile && (
                        <div className="dropdown-panel profile-panel">
                            <div className="profile-panel-header">
                                {/* <div className="avatar large">{user.avatar}</div> */}
                                <div>
                                    <p className="profile-name">{user.name}</p>
                                    <p className="profile-email">{user.email}</p>
                                </div>
                            </div>
                            <div className="profile-menu">
                                <div className="profile-menu-item" onClick={goToProfile}>
                                    <FiUser /> My Profile
                                </div>
                                <div className="profile-menu-item" onClick={goToSettings}>
                                    <FiSettings /> Settings
                                </div>
                                <div className="profile-menu-item logout" onClick={handleLogout}>
                                    <FiLogOut /> Logout
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
};

export default Header;
