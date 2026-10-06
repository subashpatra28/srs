// src/components/Dashboard/Devices/DeviceDetailsPage.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { deviceService } from '../../../services/deviceService';
import { Device, DeviceLog } from '../../../types/devices.types';
import './DeviceDetailsPage.css';

export const DeviceDetailsPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [syncing, setSyncing] = useState(false);
    const [device, setDevice] = useState<Device | null>(null);
    const [logs, setLogs] = useState<DeviceLog[]>([]);
    const [showApiKey, setShowApiKey] = useState(false);
    const [syncMessage, setSyncMessage] = useState('');
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const loadData = async () => {
            if (!id) {
                setError('Device ID is required');
                setLoading(false);
                return;
            }

            setLoading(true);
            setError(null);

            try {
                // ✅ Use correct method names
                const [deviceData, logsData] = await Promise.all([
                    deviceService.getDeviceById(id),
                    deviceService.getDeviceLogs(id),
                ]);

                setDevice(deviceData);
                setLogs(logsData);

                if (!deviceData) {
                    setError('Device not found');
                }
            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : 'Failed to load device details';
                console.error('Error loading device details:', err);
                setError(errorMessage);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [id]);

    const handleSync = async () => {
        if (!id) return;

        setSyncing(true);
        setSyncMessage('');

        try {
            // ✅ Use correct method name
            const response = await deviceService.syncDevice(id);

            if (response.success) {
                setSyncMessage('Device synced successfully');

                // Refresh device data
                const deviceData = await deviceService.getDeviceById(id);
                setDevice(deviceData);
            } else {
                setSyncMessage(response.message || 'Failed to sync device');
            }
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Error syncing device';
            console.error('Error syncing:', err);
            setSyncMessage(errorMessage);
        } finally {
            setSyncing(false);

            // Auto-clear message after 3 seconds
            setTimeout(() => setSyncMessage(''), 3000);
        }
    };

    const handleDeleteDevice = async () => {
        if (!id) return;

        if (!window.confirm('Are you sure you want to delete this device?')) {
            return;
        }

        try {
            // ✅ Use correct delete method
            await deviceService.delete(id);
            navigate('/devices');
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to delete device';
            setError(errorMessage);
            console.error('Error deleting device:', err);
        }
    };

    const handleRegenerateKey = async () => {
        if (!id) return;

        if (!window.confirm('Are you sure? This will invalidate the current API key.')) {
            return;
        }

        try {
            // ✅ Use correct method name
            const response = await deviceService.regenerateKey(id);

            if (response.success) {
                setSyncMessage('API key regenerated successfully');

                // Refresh device data to show new key
                const deviceData = await deviceService.getDeviceById(id);
                setDevice(deviceData);
            } else {
                setSyncMessage(response.message || 'Failed to regenerate API key');
            }

            setTimeout(() => setSyncMessage(''), 3000);
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to regenerate API key';
            setError(errorMessage);
            console.error('Error regenerating key:', err);
        }
    };

    const maskApiKey = (key: string): string => {
        if (!key) return 'N/A';
        return `${key.substring(0, 8)}...${key.substring(key.length - 4)}`;
    };

    if (loading) {
        return <div className="loading-state">Loading device details...</div>;
    }

    if (error && !device) {
        return (
            <div className="error-state">
                <h2>Error Loading Device</h2>
                <p>{error}</p>
                <button className="btn-primary" onClick={() => navigate('/devices')}>
                    Back to Devices
                </button>
            </div>
        );
    }

    if (!device) {
        return (
            <div className="error-state">
                <h2>Device Not Found</h2>
                <button className="btn-primary" onClick={() => navigate('/devices')}>
                    Back to Devices
                </button>
            </div>
        );
    }

    return (
        <div className="device-details-container">
            <div className="page-header">
                <button className="back-btn" onClick={() => navigate('/devices')}>
                    ← Back to Devices
                </button>
                <div className="header-actions">
                    <button
                        className="btn-secondary"
                        onClick={() => navigate(`/devices/register?edit=${id}`)}
                    >
                        Edit Device
                    </button>
                    <button className="btn-primary" onClick={handleSync} disabled={syncing}>
                        {syncing ? 'Syncing...' : 'Sync Now'}
                    </button>
                    <button className="btn-danger" onClick={handleDeleteDevice}>
                        Delete Device
                    </button>
                </div>
            </div>

            {error && (
                <div className="error-alert">
                    <p>{error}</p>
                </div>
            )}

            {syncMessage && (
                <div
                    className={`sync-message ${syncMessage.includes('Failed') || syncMessage.includes('Error') ? 'error' : 'success'}`}
                >
                    {syncMessage}
                </div>
            )}

            <div className="details-grid">
                {/* Device Information */}
                <div className="card device-card">
                    <div className="card-header">
                        <h3>Device Information</h3>
                        <span className={`status-badge status-${device.status.toLowerCase()}`}>
                            {device.status}
                        </span>
                    </div>
                    <div className="card-body">
                        <div className="device-icon">
                            {device.type === 'Biometric' && '👆'}
                            {device.type === 'RFID' && '📇'}
                            {device.type === 'Mobile' && '📱'}
                            {device.type === 'Face Recognition' && '👤'}
                        </div>
                        <h2>{device.deviceName}</h2>
                        <span className={`type-badge type-${device.type.toLowerCase().replace(' ', '-')}`}>
                            {device.type}
                        </span>

                        <div className="info-grid">
                            <div className="info-item">
                                <label>Device ID</label>
                                <span>{device.deviceId}</span>
                            </div>
                            <div className="info-item">
                                <label>Location</label>
                                <span>{device.location}</span>
                            </div>
                            <div className="info-item">
                                <label>IP Address</label>
                                <span>{device.ip || 'N/A'}</span>
                            </div>
                            <div className="info-item">
                                <label>Firmware</label>
                                <span>{device.firmwareVersion || 'N/A'}</span>
                            </div>
                            <div className="info-item">
                                <label>Created At</label>
                                <span>{device.createdAt}</span>
                            </div>
                            <div className="info-item">
                                <label>Last Sync</label>
                                <span>{device.lastSync}</span>
                            </div>
                        </div>

                        <div className="api-key-section">
                            <div className="api-key-header">
                                <label>API Key</label>
                                <button
                                    className="btn-small"
                                    onClick={handleRegenerateKey}
                                    title="Regenerate API Key"
                                >
                                    🔄 Regenerate
                                </button>
                            </div>
                            <div className="api-key-display-inline">
                                <code>{showApiKey ? device.apiKey : maskApiKey(device.apiKey)}</code>
                                <button
                                    className="btn-icon btn-toggle"
                                    onClick={() => setShowApiKey(!showApiKey)}
                                    title={showApiKey ? 'Hide API Key' : 'Show API Key'}
                                >
                                    {showApiKey ? '🙈' : '👁️'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Attendance Logs */}
                <div className="card logs-card full-width">
                    <div className="card-header">
                        <h3>Recent Attendance Records (Last 50)</h3>
                    </div>
                    <div className="card-body">
                        {logs.length > 0 ? (
                            <div className="logs-table-container">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Timestamp</th>
                                            <th>Employee</th>
                                            <th>Type</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {logs.map((log) => (
                                            <tr key={log.id}>
                                                <td>{log.timestamp}</td>
                                                <td>
                                                    <div className="employee-info">
                                                        <span className="employee-name">{log.employeeName}</span>
                                                        <span className="employee-id">{log.employeeId}</span>
                                                    </div>
                                                </td>
                                                <td>
                                                    <span
                                                        className={`log-type ${log.type
                                                            .toLowerCase()
                                                            .replace('-', '')}`}
                                                    >
                                                        {log.type}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className={`log-status ${log.status.toLowerCase()}`}>
                                                        {log.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="no-logs">
                                <p>No attendance records found for this device</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DeviceDetailsPage;