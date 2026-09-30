// src/components/Layout/Sidebar/Sidebar.tsx

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    FiHome, FiGrid, FiUsers, FiFileText, FiSettings,
    FiBarChart2, FiMessageSquare, FiChevronDown, FiChevronsLeft,
    FiChevronsRight, FiLogOut, FiHelpCircle,
    FiLock, FiUserCheck, FiCalendar, FiCheckCircle, FiMonitor
} from 'react-icons/fi';
import { type MenuItem } from '../../../types';
import { useAuth } from '../../../context/useAuth';
import './Sidebar.css';
import { BsFillCalendarCheckFill } from 'react-icons/bs';

interface SidebarProps {
    isCollapsed: boolean;
    toggleCollapse: () => void;
    isMobileOpen: boolean;
    closeMobile: () => void;
}

const menuItems: MenuItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <FiHome />, path: '/dashboard' },
    {
        id: 'projects', label: 'Projects', icon: <FiGrid />, badge: 5,
        children: [
            { id: 'all-projects', label: 'All Projects', icon: null, path: '/projects' },
            { id: 'new-project', label: 'New Project', icon: null, path: '/projects/new' },
        ],
    },

    // Attendance Menu Items
    { id: 'my-attendance', label: 'My Attendance', icon: <FiCalendar />, path: '/attendance' },
    {
        id: 'team-attendance',
        label: 'Team Attendance',
        icon: <FiUserCheck />,
        children: [
            { id: 'team-list', label: 'Team List', icon: null, path: '/attendance/team' },
            { id: 'attendance-reports', label: 'Reports', icon: null, path: '/attendance/reports' },
        ],
    },

    // Leave Management Menu Items
    { id: 'my-leaves', label: 'My Leaves', icon: <BsFillCalendarCheckFill />, path: '/leaves' },
    { id: 'leave-approvals', label: 'Leave Approvals', icon: <FiCheckCircle />, path: '/leaves/approvals' },

    // ✅ FIX: User Management (Admin Only) - Unique ID
    { id: 'user-management', label: 'Users', icon: <FiUsers />, path: '/users' },

    // ✅ FIX: Device Management (Admin Only) - Unique ID
    { id: 'device-management', label: 'Devices', icon: <FiMonitor />, path: '/devices' },

    // ✅ FIX: Reports & Analytics - Changed from 'reports' to 'reports-analytics'
    {
        id: 'reports-analytics',
        label: 'Reports',
        icon: <FiBarChart2 />,
        children: [
            { id: 'reports-dashboard', label: 'Reports Dashboard', icon: null, path: '/reports' },
            { id: 'department-analytics', label: 'Departments', icon: null, path: '/reports/departments' },
        ],
    },

    // Other Menu Items
    { id: 'documents', label: 'Documents', icon: <FiFileText />, path: '/documents' },
    { id: 'messages', label: 'Messages', icon: <FiMessageSquare />, badge: 12, path: '/messages' },
    {
        id: 'settings',
        label: 'Settings',
        icon: <FiSettings />,
        children: [
            { id: 'change-password', label: 'Change Password', icon: <FiLock />, path: '/settings/change-password' }
        ]
    },
];

const Sidebar = ({ isCollapsed, toggleCollapse, isMobileOpen, closeMobile }: SidebarProps) => {
    const [activeItem, setActiveItem] = useState('dashboard');
    const [expandedMenu, setExpandedMenu] = useState<string | null>(null);
    const { logout, user } = useAuth();
    const navigate = useNavigate();

    const handleNavigation = (path?: string) => {
        if (path) {
            navigate(path);
            closeMobile();
        }
    };

    const handleParentClick = (item: MenuItem) => {
        if (item.children) {
            if (!isCollapsed) {
                setExpandedMenu(expandedMenu === item.id ? null : item.id);
            }
        } else if (item.path) {
            setActiveItem(item.id);
            handleNavigation(item.path);
        }
    };

    const handleLogout = async (): Promise<void> => {
        await logout();
        navigate('/login', { replace: true });
    };

    // Filter menu items based on user role
    const filteredMenuItems = menuItems.filter((item) => {
        // User Management - Admin only
        if (item.id === 'user-management' && user?.role !== 'admin') {
            return false;
        }
        // Leave Approvals - Admin & Manager only
        if (item.id === 'leave-approvals' && !['admin', 'manager'].includes(user?.role || '')) {
            return false;
        }
        // Device Management - Admin only
        if (item.id === 'device-management' && user?.role !== 'admin') {
            return false;
        }
        // Reports & Analytics - Admin & Manager only
        if (item.id === 'reports-analytics' && !['admin', 'manager'].includes(user?.role || '')) {
            return false;
        }
        // Team Attendance - Admin & Manager only
        if (item.id === 'team-attendance' && !['admin', 'manager'].includes(user?.role || '')) {
            return false;
        }
        return true;
    });

    return (
        <>
            {isMobileOpen && <div className="sidebar-overlay" onClick={closeMobile} />}

            <aside className={`sidebar ${isCollapsed ? 'collapsed' : ''} ${isMobileOpen ? 'mobile-open' : ''}`}>
                {/* Logo */}
                <div className="sidebar-header">
                    <div className="sidebar-logo">
                        <div className="logo-icon">SR</div>
                        {!isCollapsed && <span className="logo-text">SRS Portal</span>}
                    </div>
                </div>

                {/* Floating collapse toggle */}
                <button className="collapse-toggle-btn" onClick={toggleCollapse}>
                    {isCollapsed ? <FiChevronsRight /> : <FiChevronsLeft />}
                </button>

                {/* Menu */}
                <nav className="sidebar-menu">
                    {filteredMenuItems.map((item) => (
                        <div
                            key={item.id}
                            className={`menu-group ${item.children ? 'has-children' : ''}`}
                        >
                            <div
                                className="menu-item"
                                data-tooltip={item.label}
                                onClick={() => handleParentClick(item)}
                            >
                                <span className="menu-icon">{item.icon}</span>
                                {!isCollapsed && (
                                    <>
                                        <span className="menu-label">{item.label}</span>
                                        {item.badge && <span className="menu-badge">{item.badge}</span>}
                                        {item.children && (
                                            <FiChevronDown
                                                className={`menu-arrow ${expandedMenu === item.id ? 'rotated' : ''}`}
                                            />
                                        )}
                                    </>
                                )}
                                {isCollapsed && item.children && <span className="has-children-dot" />}
                            </div>

                            {item.children && (
                                <div
                                    className={`submenu 
                                    ${!isCollapsed && expandedMenu === item.id ? 'open' : ''} 
                                    ${isCollapsed ? 'flyout-menu' : ''}`}
                                >
                                    {isCollapsed && <div className="flyout-header">{item.label}</div>}
                                    {item.children.map((child) => (
                                        <div
                                            key={child.id}
                                            className={`submenu-item ${activeItem === child.id ? 'active' : ''}`}
                                            onClick={() => {
                                                setActiveItem(child.id);
                                                handleNavigation(child.path);
                                                closeMobile();
                                            }}
                                        >
                                            {!isCollapsed && <span className="submenu-dot" />}
                                            {child.label}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </nav>

                {/* Footer of Sidebar */}
                <div className="sidebar-footer">
                    <div className="sidebar-footer-item" data-tooltip="Help Center">
                        <FiHelpCircle />
                        {!isCollapsed && <span>Help Center</span>}
                    </div>
                    <div
                        className="sidebar-footer-item logout"
                        data-tooltip="Logout"
                        onClick={handleLogout}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                handleLogout();
                            }
                        }}
                    >
                        <FiLogOut />
                        {!isCollapsed && <span>Logout</span>}
                    </div>
                </div>
            </aside>
        </>
    );
};

export default Sidebar;