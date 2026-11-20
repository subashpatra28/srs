// src/components/Layout/Sidebar/Sidebar.tsx

import { useState, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    FiHome, FiUser, FiCalendar,
    FiBarChart2, FiSettings, FiBell, FiLogOut, FiHelpCircle,
    FiChevronDown, FiChevronsLeft, FiChevronsRight, FiUsers, FiMonitor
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
    { id: 'my-profile', label: 'My Profile', icon: <FiUser />, path: '/profile' },
    {
        id: 'attendance',
        label: 'Attendance',
        icon: <FiCalendar />,
        children: [
            { id: 'my-attendance', label: 'My Attendance', icon: null, path: '/attendance' },
            { id: 'team-attendance', label: 'Team Attendance', icon: null, path: '/attendance/team', roles: ['admin', 'manager'] },
            { id: 'attendance-reports', label: 'Attendance Reports', icon: null, path: '/attendance/reports', roles: ['admin', 'manager'] },
            { id: 'import-attendance', label: 'Import Report', icon: null, path: '/attendance/import', roles: ['admin'] },
        ],
    },
    {
        id: 'leave-management',
        label: 'Leave Management',
        icon: <BsFillCalendarCheckFill />,
        children: [
            { id: 'my-leaves', label: 'My Leaves', icon: null, path: '/leaves' },
            { id: 'leave-approvals', label: 'Leave Approvals', icon: null, path: '/leaves/approvals', roles: ['admin', 'manager'] },
            { id: 'leave-history', label: 'Leave History', icon: null, path: '/leaves/approvals', roles: ['admin', 'manager'] },
        ],
    },
    {
        id: 'user-management',
        label: 'User Management',
        icon: <FiUsers />,
        path: '/users',
        roles: ['admin'],
        children: [
            { id: 'all-users', label: 'All Users', icon: null, path: '/users', roles: ['admin'] },
            { id: 'add-user', label: 'Add User', icon: null, path: '/users/add', roles: ['admin'] },
            { id: 'onboarding', label: 'Onboarding', icon: null, path: '/users/onboarding', roles: ['admin'] },
        ],
    },
    {
        id: 'device-management',
        label: 'Device Management',
        icon: <FiMonitor />,
        path: '/devices',
        roles: ['admin'],
        children: [
            { id: 'all-devices', label: 'All Devices', icon: null, path: '/devices', roles: ['admin'] },
            { id: 'register-device', label: 'Register Device', icon: null, path: '/devices/register', roles: ['admin'] },
        ],
    },
    {
        id: 'reports-analytics',
        label: 'Reports & Analytics',
        icon: <FiBarChart2 />,
        roles: ['admin'],
        children: [
            { id: 'reports-dashboard', label: 'Reports Dashboard', icon: null, path: '/reports', roles: ['admin'] },
            { id: 'department-analytics', label: 'Department Analytics', icon: null, path: '/reports/departments', roles: ['admin'] },
        ],
    },
    { id: 'notifications', label: 'Notifications', icon: <FiBell />, path: '/notifications' },
    {
        id: 'settings',
        label: 'Settings',
        icon: <FiSettings />,
        children: [
            { id: 'change-password', label: 'Change Password', icon: null, path: '/settings/change-password' },
            { id: 'system-settings', label: 'System Settings', icon: null, path: '/settings/system', roles: ['admin'] },
            { id: 'shift-management', label: 'Shift Management', icon: null, path: '/settings/shifts', roles: ['admin'] },
            { id: 'asset-management', label: 'Asset Management', icon: null, path: '/settings/assets', roles: ['admin'] },
            { id: 'document-expiry', label: 'Document Expiry', icon: null, path: '/settings/document-expiry', roles: ['admin'] },
            { id: 'audit-logs', label: 'Audit Logs', icon: null, path: '/settings/audit-logs', roles: ['admin'] },
        ],
    },
];

const Sidebar = ({ isCollapsed, toggleCollapse, isMobileOpen, closeMobile }: SidebarProps) => {
    // ✅ Only keep state that actually needs to be state (user-controlled)
    const [expandedMenu, setExpandedMenu] = useState<string | null>(null);

    const { logout, user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    // ✅ Compute filtered menu items (pure computation)
    const filteredMenuItems = useMemo(() => {
        const filterMenuItems = (items: MenuItem[]): MenuItem[] => {
            return items.reduce<MenuItem[]>((visible, item) => {
                if (item.roles && !item.roles.some((role) => role.toLowerCase() === (user?.role || '').toLowerCase())) {
                    return visible;
                }

                const children = item.children ? filterMenuItems(item.children) : undefined;
                if (item.children && children?.length === 0 && !item.path) {
                    return visible;
                }

                visible.push({ ...item, ...(children ? { children } : {}) });
                return visible;
            }, []);
        };
        return filterMenuItems(menuItems);
    }, [user?.role]);

    // ✅ Compute active item from URL (pure computation, NO state needed)
    const activeItem = useMemo(() => {
        const currentPath = location.pathname;
        const active = filteredMenuItems.find(item => {
            if (item.path === currentPath) return true;
            if (item.children) {
                return item.children.some(child => child.path === currentPath);
            }
            return false;
        });
        return active ? active.id : 'dashboard';
    }, [location.pathname, filteredMenuItems]);

    // ✅ Compute which menu should be expanded from URL (pure computation)
    const autoExpandedMenu = useMemo(() => {
        const currentPath = location.pathname;
        const parent = filteredMenuItems.find(item =>
            item.children?.some(child => child.path === currentPath)
        );
        return parent ? parent.id : null;
    }, [location.pathname, filteredMenuItems]);

    // ✅ Use auto-expanded menu OR user-controlled expanded menu
    // A manual selection must be allowed to override the route-derived menu.
    // Otherwise the currently active submenu remains forced open and other
    // parent menus cannot be opened until navigation completes.
    const effectiveExpandedMenu = expandedMenu ?? autoExpandedMenu;

    const handleNavigation = (path?: string) => {
        if (path) {
            navigate(path);
            closeMobile();
        }
    };

    const handleParentClick = (item: MenuItem) => {
        if (item.children) {
            if (!isCollapsed) {
                // User can still toggle menus manually
                setExpandedMenu(expandedMenu === item.id ? null : item.id);
            }
        } else if (item.path) {
            handleNavigation(item.path);
        }
    };

    const handleLogout = async (): Promise<void> => {
        await logout();
        navigate('/login', { replace: true });
    };

    return (
        <>
            {isMobileOpen && <div className="sidebar-overlay" onClick={closeMobile} />}

            <aside className={`sidebar ${isCollapsed ? 'collapsed' : ''} ${isMobileOpen ? 'mobile-open' : ''}`}>
                <div className="sidebar-header">
                    <div className="sidebar-logo">
                        <div className="logo-icon">SRS</div>
                        {!isCollapsed && <span className="logo-text">SRS System</span>}
                    </div>
                </div>

                <button className="collapse-toggle-btn" onClick={toggleCollapse}>
                    {isCollapsed ? <FiChevronsRight /> : <FiChevronsLeft />}
                </button>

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
                                                className={`menu-arrow ${effectiveExpandedMenu === item.id ? 'rotated' : ''}`}
                                            />
                                        )}
                                    </>
                                )}
                                {isCollapsed && item.children && <span className="has-children-dot" />}
                            </div>

                            {item.children && (
                                <div
                                    className={`submenu 
                                    ${!isCollapsed && effectiveExpandedMenu === item.id ? 'open' : ''} 
                                    ${isCollapsed ? 'flyout-menu' : ''}`}
                                >
                                    {isCollapsed && <div className="flyout-header">{item.label}</div>}
                                    {item.children.map((child) => (
                                        <div
                                            key={child.id}
                                            className={`submenu-item ${activeItem === child.id ? 'active' : ''}`}
                                            onClick={() => {
                                                setExpandedMenu(null);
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
