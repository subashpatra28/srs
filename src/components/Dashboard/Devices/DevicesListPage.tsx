// src/components/Dashboard/Devices/DevicesListPage.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { deviceService } from '../../../services/deviceService';
import { Device, DeviceType, DeviceStatus, DeviceFilters } from '../../../types/devices.types';
import './DevicesListPage.css';

export const DevicesListPage: React.FC = () => {
    const [devices, setDevices] = useState<Device[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filters, setFilters] = useState<DeviceFilters>({
        type: 'All',
        status: 'All',
        location: 'All',
        search: '',
    });
    const [locations, setLocations] = useState<string[]>([]);
    const navigate = useNavigate();

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            setError(null);
            try {
                // ✅ Use correct method names
                const [devicesData, locationsData] = await Promise.all([
                    deviceService.getDevices(),
                    deviceService.getLocations(),
                ]);
                setDevices(devicesData);
                setLocations(locationsData);
            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : 'Failed to load devices';
                console.error('Error loading devices:', err);
                setError(errorMessage);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, []);

    const filteredDevices = devices.filter((device) => {
        if (filters.type && filters.type !== 'All' && device.type !== filters.type) return false;
        if (filters.status && filters.status !== 'All' && device.status !== filters.status) return false;
        if (filters.location && filters.location !== 'All' && device.location !== filters.location) return false;
        if (filters.search) {
            const searchLower = filters.search.toLowerCase();
            return (
                device.deviceName.toLowerCase().includes(searchLower) ||
                device.deviceId.toLowerCase().includes(searchLower) ||
                device.location.toLowerCase().includes(searchLower)
            );
        }
        return true;
    });

    const handleStatusToggle = async (deviceId: string, currentStatus: DeviceStatus) => {
        const newStatus: DeviceStatus = currentStatus === 'Active' ? 'Inactive' : 'Active';

        if (!window.confirm(`Are you sure you want to change this device to ${newStatus.toLowerCase()}?`)) {
            return;
        }

        try {
            // ✅ Use correct method name
            const response = await deviceService.toggleStatus(deviceId, newStatus);

            if (response.success) {
                setDevices(devices.map((d) => (d.id === deviceId ? { ...d, status: newStatus } : d)));
            } else {
                setError(response.message || 'Failed to update device status');
            }
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to update device status';
            console.error('Error toggling status:', err);
            setError(errorMessage);
        }
    };

    const handleRegenerateKey = async (deviceId: string) => {
        if (!window.confirm('Regenerating API key will invalidate the current key. Continue?')) {
            return;
        }

        try {
            // ✅ Use correct method name (regenerateApiKey or regenerateKey)
            const response = await deviceService.regenerateApiKey(deviceId);

            if (response.success && response.apiKey) {
                alert(`New API Key: ${response.apiKey}\n\nPlease save this key securely!`);
                // Refresh device data to reflect changes
                const updatedDevice = await deviceService.getDeviceById(deviceId);
                if (updatedDevice) {
                    setDevices(devices.map((d) => (d.id === deviceId ? updatedDevice : d)));
                }
            } else {
                setError(response.message || 'Failed to regenerate API key');
            }
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to regenerate API key';
            console.error('Error regenerating key:', err);
            setError(errorMessage);
        }
    };

    const handleDeleteDevice = async (deviceId: string, deviceName: string) => {
        if (!window.confirm(`Are you sure you want to delete "${deviceName}"? This action cannot be undone.`)) {
            return;
        }

        try {
            await deviceService.delete(deviceId);
            setDevices(devices.filter((d) => d.id !== deviceId));
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to delete device';
            console.error('Error deleting device:', err);
            setError(errorMessage);
        }
    };

    return (
        <div className="devices-list-container">
            <div className="page-header">
                <div>
                    <h2>Device Management</h2>
                    <p className="page-subtitle">Manage and monitor all attendance devices</p>
                </div>
                <button className="btn-primary" onClick={() => navigate('/devices/register')}>
                    + Register New Device
                </button>
            </div>

            {error && (
                <div className="error-alert">
                    <p>{error}</p>
                    <button onClick={() => setError(null)}>✕</button>
                </div>
            )}

            <div className="filters-section">
                <div className="search-bar">
                    <input
                        type="text"
                        placeholder="Search by device name, ID, or location..."
                        value={filters.search}
                        onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                    />
                </div>

                <div className="filter-group">
                    <select
                        value={filters.type}
                        onChange={(e) => setFilters({ ...filters, type: e.target.value as DeviceType | 'All' })}
                    >
                        <option value="All">All Types</option>
                        <option value="Biometric">Biometric</option>
                        <option value="RFID">RFID</option>
                        <option value="Mobile">Mobile</option>
                        <option value="Face Recognition">Face Recognition</option>
                    </select>

                    <select
                        value={filters.status}
                        onChange={(e) => setFilters({ ...filters, status: e.target.value as DeviceStatus | 'All' })}
                    >
                        <option value="All">All Status</option>
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                        <option value="Offline">Offline</option>
                    </select>

                    <select
                        value={filters.location}
                        onChange={(e) => setFilters({ ...filters, location: e.target.value as string | 'All' })}
                    >
                        <option value="All">All Locations</option>
                        {locations.map((loc) => (
                            <option key={loc} value={loc}>
                                {loc}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {loading ? (
                <div className="loading-state">Loading devices...</div>
            ) : (
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Device ID</th>
                                <th>Device Name</th>
                                <th>Type</th>
                                <th>Location</th>
                                <th>Status</th>
                                <th>Last Sync</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredDevices.length > 0 ? (
                                filteredDevices.map((device) => (
                                    <tr key={device.id}>
                                        <td className="device-id">{device.deviceId}</td>
                                        <td className="device-name">{device.deviceName}</td>
                                        <td>
                                            <span className={`type-badge type-${device.type.toLowerCase().replace(' ', '-')}`}>
                                                {device.type}
                                            </span>
                                        </td>
                                        <td>{device.location}</td>
                                        <td>
                                            <div className="status-toggle-container">
                                                <span className={`status-indicator status-${device.status.toLowerCase()}`}></span>
                                                <label className="toggle-switch">
                                                    <input
                                                        type="checkbox"
                                                        checked={device.status === 'Active'}
                                                        onChange={() => handleStatusToggle(device.id, device.status)}
                                                        disabled={device.status === 'Offline'}
                                                        title={device.status === 'Offline' ? 'Cannot toggle offline devices' : 'Toggle device status'}
                                                    />
                                                    <span className="toggle-slider"></span>
                                                </label>
                                            </div>
                                        </td>
                                        <td className="last-sync">{device.lastSync}</td>
                                        <td>
                                            <div className="action-buttons">
                                                <button
                                                    className="btn-icon btn-view"
                                                    onClick={() => navigate(`/devices/${device.id}`)}
                                                    title="View Details"
                                                >
                                                    👁️
                                                </button>
                                                <button
                                                    className="btn-icon btn-edit"
                                                    onClick={() => navigate(`/devices/register?edit=${device.id}`)}
                                                    title="Edit Device"
                                                >
                                                    ✏️
                                                </button>
                                                <button
                                                    className="btn-icon btn-key"
                                                    onClick={() => handleRegenerateKey(device.id)}
                                                    title="Regenerate API Key"
                                                >
                                                    🔑
                                                </button>
                                                <button
                                                    className="btn-icon btn-delete"
                                                    onClick={() => handleDeleteDevice(device.id, device.deviceName)}
                                                    title="Delete Device"
                                                >
                                                    🗑️
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={7} style={{ textAlign: 'center', padding: '40px' }}>
                                        No devices found
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default DevicesListPage;