// src/components/Layout/Header/Header.tsx

import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    FiMenu, FiSearch, FiBell, FiMoon, FiSun,
    FiSettings, FiUser, FiLogOut, FiChevronDown
} from 'react-icons/fi';
import { type NotificationItem } from '../../../types';
import { useAuth } from '../../../context/useAuth';
import './Header.css';
import {currentUser as user} from "../../../data/currentUser"
interface HeaderProps {
    toggleSidebar: () => void;
    toggleMobileSidebar: () => void;
    theme: 'light' | 'dark';
    toggleTheme: () => void;
}

const notifications: NotificationItem[] = [
    { id: '1', title: 'New Requirement Added', message: 'SRS-102 was added to project.', time: '2m ago', isRead: false, type: 'info' },
    { id: '2', title: 'Review Completed', message: 'John approved SRS-098.', time: '1h ago', isRead: false, type: 'success' },
    { id: '3', title: 'Deadline Approaching', message: 'Document review due tomorrow.', time: '3h ago', isRead: true, type: 'warning' },
];

// const user: UserProfile = {
//     name: 'Alex Morgan',
//     email: 'alex.morgan@srsportal.com',
//     avatar: 'AM',
//     role: 'Project Manager',
// };

const Header = ({ toggleSidebar, toggleMobileSidebar, theme, toggleTheme }: HeaderProps) => {
    const [showNotifications, setShowNotifications] = useState(false);
    const [showProfile, setShowProfile] = useState(false);
    const notifRef = useRef<HTMLDivElement>(null);
    const profileRef = useRef<HTMLDivElement>(null);
    const { logout } = useAuth();
    const navigate = useNavigate();

    const unreadCount = notifications.filter(n => !n.isRead).length;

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
        navigate('/settings/change-password');
    };
    return (
        <header className="header">
            <div className="header-left">
                <button className="icon-btn desktop-toggle" onClick={toggleSidebar}>
                    <FiMenu />
                </button>
                <button className="icon-btn mobile-toggle" onClick={toggleMobileSidebar}>
                    <FiMenu />
                </button>

                <div className="search-box">
                    <FiSearch className="search-icon" />
                    <input type="text" placeholder="Search requirements, documents..." />
                </div>
            </div>

            <div className="header-right">
                <button className="icon-btn theme-toggle" onClick={toggleTheme}>
                    {theme === 'light' ? <FiMoon /> : <FiSun />}
                </button>

                <div className="dropdown-wrapper" ref={notifRef}>
                    <button className="icon-btn" onClick={() => setShowNotifications(!showNotifications)}>
                        <FiBell />
                        {unreadCount > 0 && <span className="notif-dot">{unreadCount}</span>}
                    </button>

                    {showNotifications && (
                        <div className="dropdown-panel notif-panel">
                            <div className="dropdown-header">
                                <h4>Notifications</h4>
                                <span className="mark-read">Mark all read</span>
                            </div>
                            <div className="notif-list">
                                {notifications.map(n => (
                                    <div key={n.id} className={`notif-item ${!n.isRead ? 'unread' : ''}`}>
                                        <span className={`notif-icon-dot type-${n.type}`} />
                                        <div className="notif-content">
                                            <p className="notif-title">{n.title}</p>
                                            <p className="notif-message">{n.message}</p>
                                            <span className="notif-time">{n.time}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="dropdown-footer">View all notifications</div>
                        </div>
                    )}
                </div>

                <div className="dropdown-wrapper" ref={profileRef}>
                    <div className="profile-trigger" onClick={() => setShowProfile(!showProfile)}>
                        <div className="avatar">{user.avatar}</div>
                        <div className="profile-info">
                            <span className="profile-name">{user.name}</span>
                            <span className="profile-role">{user.role}</span>
                        </div>
                        <FiChevronDown className={`chevron ${showProfile ? 'rotated' : ''}`} />
                    </div>

                    {showProfile && (
                        <div className="dropdown-panel profile-panel">
                            <div className="profile-panel-header">
                                <div className="avatar large">{user.avatar}</div>
                                <div>
                                    <p className="profile-name">{user.name}</p>
                                    <p className="profile-email">{user.email}</p>
                                </div>
                            </div>
                            <div className="profile-menu">
                                <div className="profile-menu-item" onClick={goToProfile}><FiUser /> My Profile</div>
                                <div className="profile-menu-item" onClick={goToSettings}><FiSettings /> Account Settings</div>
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