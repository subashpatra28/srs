import { useState, useEffect, useRef, type ReactNode } from 'react';
import Sidebar from '../Layout/Sidebar/Sidebar';
import Header from '../Layout/Header/Header';
import Footer from '../Layout/Footer/Footer';
import './DashboardLayout.css';

interface DashboardLayoutProps {
    children: ReactNode;
}

type DeviceType = 'mobile' | 'tablet' | 'desktop';

const getDeviceType = (width: number): DeviceType => {
    if (width <= 768) return 'mobile';
    if (width <= 1024) return 'tablet';
    return 'desktop';
};

const DashboardLayout = ({ children }: DashboardLayoutProps) => {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isMobileOpen, setIsMobileOpen] = useState(false);
    const [theme, setTheme] = useState<'light' | 'dark'>('light');
    const prevDevice = useRef<DeviceType>(getDeviceType(window.innerWidth));

    // Theme
    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
    }, [theme]);

    // Responsive auto-behavior — only triggers when crossing a breakpoint,
    // so it won't fight the user's manual toggle within the same range.
    useEffect(() => {
        const applyDeviceDefaults = (device: DeviceType) => {
            if (device === 'tablet') {
                setIsCollapsed(true);
                setIsMobileOpen(false);
            } else if (device === 'mobile') {
                setIsCollapsed(false); // full labels inside overlay
                setIsMobileOpen(false);
            } else {
                setIsCollapsed(false); // desktop default: expanded
            }
        };

        // Apply immediately on mount
        applyDeviceDefaults(prevDevice.current);

        const handleResize = () => {
            const device = getDeviceType(window.innerWidth);
            if (device !== prevDevice.current) {
                applyDeviceDefaults(device);
                prevDevice.current = device;
            }
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    return (
        <div className="dashboard-layout">
            <Sidebar
                isCollapsed={isCollapsed}
                toggleCollapse={() => setIsCollapsed(!isCollapsed)}
                isMobileOpen={isMobileOpen}
                closeMobile={() => setIsMobileOpen(false)}
            />

            <div className={`main-wrapper ${isCollapsed ? 'collapsed' : ''}`}>
                <Header
                    toggleSidebar={() => setIsCollapsed(!isCollapsed)}
                    toggleMobileSidebar={() => setIsMobileOpen(!isMobileOpen)}
                    theme={theme}
                    toggleTheme={() => setTheme(theme === 'light' ? 'dark' : 'light')}
                />

                <main className="main-content">
                    {children}
                </main>

                <Footer />
            </div>
        </div>
    );
};

export default DashboardLayout;