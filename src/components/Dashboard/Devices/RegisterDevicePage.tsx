// src/components/Dashboard/Devices/RegisterDevicePage.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { deviceService } from '../../../services/deviceService';
import { DeviceFormData } from '../../../types/devices.types';
import './DeviceFormPage.css';

export const RegisterDevicePage: React.FC = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const editId = searchParams.get('edit');

    const [loading, setLoading] = useState(false);
    const [dataLoading, setDataLoading] = useState(true);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [generatedApiKey, setGeneratedApiKey] = useState('');
    const [locations, setLocations] = useState<string[]>([]);
    const [formData, setFormData] = useState<DeviceFormData>({
        deviceId: '',
        deviceName: '',
        type: 'Biometric',
        location: '',
        generateApiKey: true,
        ipAddress: '',
        latitude: undefined,
        longitude: undefined,
        geofenceRadiusMeters: undefined,
    });

    useEffect(() => {
        const loadData = async () => {
            setDataLoading(true);
            setError('');
            try {
                // Load locations
                const locs = await deviceService.getLocations();
                setLocations(locs);

                // Load existing device if editing
                if (editId) {
                    const device = await deviceService.getDeviceById(editId);
                    if (device) {
                        setFormData({
                            deviceId: device.deviceId,
                            deviceName: device.deviceName,
                            type: device.type,
                            location: device.location,
                            generateApiKey: false, // Don't generate API key on edit
                            ipAddress: device.ip || '',
                            latitude: device.latitude,
                            longitude: device.longitude,
                            geofenceRadiusMeters: device.geofenceRadiusMeters,
                        });
                    } else {
                        setError('Device not found');
                    }
                }
            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : 'Failed to load data';
                console.error('Error loading data:', err);
                setError(errorMessage);
            } finally {
                setDataLoading(false);
            }
        };

        loadData();
    }, [editId]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const checked = (e.target as HTMLInputElement).checked;

        setFormData((prev) => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value,
        }));
    };

    const validateForm = (): boolean => {
        if (!formData.deviceId.trim()) {
            setError('Device ID is required');
            return false;
        }
        if (!formData.deviceName.trim()) {
            setError('Device Name is required');
            return false;
        }
        if (!formData.type) {
            setError('Device Type is required');
            return false;
        }
        if (!formData.location) {
            setError('Location is required');
            return false;
        }

        // Validate IP address format if provided
        if (formData.ipAddress) {
            const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
            if (!ipRegex.test(formData.ipAddress)) {
                setError('Invalid IP address format (e.g., 192.168.1.100)');
                return false;
            }
        }

        const geofenceConfigured = formData.latitude !== undefined || formData.longitude !== undefined || formData.geofenceRadiusMeters !== undefined;
        if (geofenceConfigured && (formData.latitude === undefined || formData.longitude === undefined || formData.geofenceRadiusMeters === undefined)) {
            setError('Latitude, longitude, and radius are required together for a geofence');
            return false;
        }
        if (formData.latitude !== undefined && (formData.latitude < -90 || formData.latitude > 90)) {
            setError('Latitude must be between -90 and 90');
            return false;
        }
        if (formData.longitude !== undefined && (formData.longitude < -180 || formData.longitude > 180)) {
            setError('Longitude must be between -180 and 180');
            return false;
        }
        if (formData.geofenceRadiusMeters !== undefined && formData.geofenceRadiusMeters <= 0) {
            setError('Geofence radius must be greater than zero');
            return false;
        }

        return true;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccessMessage('');
        setGeneratedApiKey('');

        if (!validateForm()) {
            return;
        }

        setLoading(true);
        try {
            if (editId) {
                // Update existing device
                const response = await deviceService.updateDevice(editId, formData);
                if (response.success) {
                    setSuccessMessage('Device updated successfully!');
                    setTimeout(() => navigate('/devices'), 1500);
                } else {
                    setError(response.message || 'Failed to update device');
                }
            } else {
                // Register new device
                const response = await deviceService.registerDevice(formData);
                if (response.success) {
                    if (response.apiKey && formData.generateApiKey) {
                        setGeneratedApiKey(response.apiKey);
                        setSuccessMessage('Device registered successfully!');
                    } else {
                        setSuccessMessage('Device registered successfully!');
                        setTimeout(() => navigate('/devices'), 1500);
                    }
                } else {
                    setError(response.message || 'Failed to register device');
                }
            }
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to process request';
            console.error('Error:', err);
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    if (dataLoading) {
        return (
            <div className="device-form-container">
                <div className="loading-state">Loading form data...</div>
            </div>
        );
    }

    return (
        <div className="device-form-container">
            <div className="form-header">
                <button className="back-btn" onClick={() => navigate('/devices')}>
                    ← Back to Devices
                </button>
                <div>
                    <h2>{editId ? 'Edit Device' : 'Register New Device'}</h2>
                    <p className="form-subtitle">
                        {editId
                            ? 'Update the device information below'
                            : 'Fill in the details to register a new attendance device'}
                    </p>
                </div>
            </div>

            {error && (
                <div className="error-message">
                    <span>{error}</span>
                    <button onClick={() => setError('')}>✕</button>
                </div>
            )}

            {successMessage && (
                <div className="success-message">
                    <span>{successMessage}</span>
                </div>
            )}

            {generatedApiKey ? (
                <div className="api-key-display">
                    <div className="api-key-header">
                        <h3>✓ API Key Generated</h3>
                    </div>
                    <div className="api-key-content">
                        <p className="api-key-warning">
                            ⚠️ Please save this key securely. It will <strong>NOT</strong> be shown again!
                        </p>
                        <div className="api-key-box">
                            <code>{generatedApiKey}</code>
                            <button
                                className="btn-copy"
                                onClick={() => {
                                    navigator.clipboard.writeText(generatedApiKey);
                                    alert('API Key copied to clipboard!');
                                }}
                                title="Copy to clipboard"
                            >
                                📋 Copy
                            </button>
                        </div>
                        <button
                            className="btn-primary"
                            onClick={() => navigate('/devices')}
                        >
                            Continue to Devices
                        </button>
                    </div>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="device-form">
                    <div className="form-grid">
                        <div className="form-group">
                            <label htmlFor="deviceId">
                                Device ID <span className="required">*</span>
                            </label>
                            <input
                                id="deviceId"
                                type="text"
                                name="deviceId"
                                value={formData.deviceId}
                                onChange={handleChange}
                                placeholder="e.g., DEV001"
                                disabled={!!editId}
                                title={editId ? 'Device ID cannot be changed' : ''}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="latitude">Geofence Latitude</label>
                            <input id="latitude" type="number" name="latitude" value={formData.latitude ?? ''} onChange={handleChange} min="-90" max="90" step="any" placeholder="e.g., 12.9716" />
                        </div>

                        <div className="form-group">
                            <label htmlFor="longitude">Geofence Longitude</label>
                            <input id="longitude" type="number" name="longitude" value={formData.longitude ?? ''} onChange={handleChange} min="-180" max="180" step="any" placeholder="e.g., 77.5946" />
                        </div>

                        <div className="form-group">
                            <label htmlFor="geofenceRadiusMeters">Geofence Radius (meters)</label>
                            <input id="geofenceRadiusMeters" type="number" name="geofenceRadiusMeters" value={formData.geofenceRadiusMeters ?? ''} onChange={handleChange} min="1" step="1" placeholder="e.g., 100" />
                            <small className="form-hint">Leave all three fields empty to disable location validation.</small>
                        </div>

                        <div className="form-group">
                            <label htmlFor="deviceName">
                                Device Name <span className="required">*</span>
                            </label>
                            <input
                                id="deviceName"
                                type="text"
                                name="deviceName"
                                value={formData.deviceName}
                                onChange={handleChange}
                                placeholder="e.g., Main Entrance Scanner"
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="type">
                                Device Type <span className="required">*</span>
                            </label>
                            <select
                                id="type"
                                name="type"
                                value={formData.type}
                                onChange={handleChange}
                            >
                                <option value="Biometric">Biometric Scanner</option>
                                <option value="RFID">RFID Reader</option>
                                <option value="Mobile">Mobile App</option>
                                <option value="Face Recognition">Face Recognition</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="location">
                                Location <span className="required">*</span>
                            </label>
                            <select
                                id="location"
                                name="location"
                                value={formData.location}
                                onChange={handleChange}
                            >
                                <option value="">-- Select Location --</option>
                                {locations.length > 0 ? (
                                    locations.map((loc) => (
                                        <option key={loc} value={loc}>
                                            {loc}
                                        </option>
                                    ))
                                ) : (
                                    <option disabled>No locations available</option>
                                )}
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="ipAddress">IP Address</label>
                            <input
                                id="ipAddress"
                                type="text"
                                name="ipAddress"
                                value={formData.ipAddress}
                                onChange={handleChange}
                                placeholder="e.g., 192.168.1.100"
                            />
                            <small className="form-hint">Format: xxx.xxx.xxx.xxx</small>
                        </div>

                        {!editId && (
                            <div className="form-group checkbox-group">
                                <label className="checkbox-label" htmlFor="generateApiKey">
                                    <input
                                        id="generateApiKey"
                                        type="checkbox"
                                        name="generateApiKey"
                                        checked={formData.generateApiKey}
                                        onChange={handleChange}
                                    />
                                    <span>Auto-generate API Key</span>
                                </label>
                                <small className="form-hint">
                                    Check to generate an API key for device integration
                                </small>
                            </div>
                        )}
                    </div>

                    <div className="form-actions">
                        <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => navigate('/devices')}
                        >
                            Cancel
                        </button>
                        <button type="submit" className="btn-primary" disabled={loading}>
                            {loading
                                ? editId
                                    ? 'Updating...'
                                    : 'Registering...'
                                : editId
                                    ? 'Update Device'
                                    : 'Register Device'}
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
};

export default RegisterDevicePage;
