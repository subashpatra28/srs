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
    });

    useEffect(() => {
        const loadData = async () => {
            try {
                const locs = await deviceService.getLocations();
                setLocations(locs);

                if (editId) {
                    const device = await deviceService.getDeviceById(editId);
                    if (device) {
                        setFormData({
                            deviceId: device.deviceId,
                            deviceName: device.deviceName,
                            type: device.type,
                            location: device.location,
                            generateApiKey: false,
                            ipAddress: device.ip || '',
                        });
                    }
                }
            } catch (error) {
                console.error('Error loading data:', error);
                setError('Failed to load data');
            }
        };

        loadData();
    }, [editId]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const checked = (e.target as HTMLInputElement).checked;
        setFormData({
            ...formData,
            [name]: type === 'checkbox' ? checked : value
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccessMessage('');
        setGeneratedApiKey('');

        if (
            !formData.deviceId ||
            !formData.deviceName ||
            !formData.location
        ) {
            setError('Please fill in all required fields');
            return;
        }

        setLoading(true);
        try {
            if (editId) {
                const response = await deviceService.updateDevice(editId, formData);
                if (response.success) {
                    setSuccessMessage('Device updated successfully');
                    setTimeout(() => navigate('/devices'), 1500);
                } else {
                    setError(response.message || 'Failed to update device');
                }
            } else {
                const response = await deviceService.registerDevice(formData);
                if (response.success) {
                    if (response.apiKey) {
                        setGeneratedApiKey(response.apiKey);
                        setSuccessMessage('Device registered successfully');
                    } else {
                        navigate('/devices');
                    }
                } else {
                    setError(response.message || 'Failed to register device');
                }
            }
        } catch (err) {
            console.error('Error:', err);
            setError('Failed to process request');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="device-form-container">
            <div className="form-header">
                <button className="back-btn" onClick={() => navigate('/devices')}>
                    ← Back to Devices
                </button>
                <h2>{editId ? 'Edit Device' : 'Register New Device'}</h2>
            </div>

            {error && <div className="error-message">{error}</div>}
            {successMessage && <div className="success-message">{successMessage}</div>}

            {generatedApiKey && (
                <div className="api-key-display">
                    <h3>API Key Generated</h3>
                    <p>Please save this key securely. It will not be shown again!</p>
                    <code>{generatedApiKey}</code>
                    <button className="btn-secondary" onClick={() => navigate('/devices')}>
                        Continue to Devices
                    </button>
                </div>
            )}

            {!generatedApiKey && (
                <form onSubmit={handleSubmit} className="device-form">
                    <div className="form-grid">
                        <div className="form-group">
                            <label>Device ID *</label>
                            <input
                                type="text"
                                name="deviceId"
                                value={formData.deviceId}
                                onChange={handleChange}
                                placeholder="e.g., DEV001"
                                required
                                disabled={!!editId}
                            />
                        </div>

                        <div className="form-group">
                            <label>Device Name *</label>
                            <input
                                type="text"
                                name="deviceName"
                                value={formData.deviceName}
                                onChange={handleChange}
                                placeholder="e.g., Main Entrance Scanner"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Device Type *</label>
                            <select name="type" value={formData.type} onChange={handleChange} required>
                                <option value="Biometric">Biometric</option>
                                <option value="RFID">RFID</option>
                                <option value="Mobile">Mobile</option>
                                <option value="Face Recognition">Face Recognition</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label>Location *</label>
                            <select name="location" value={formData.location} onChange={handleChange} required>
                                <option value="">Select Location</option>
                                {locations.map((loc) => (
                                    <option key={loc} value={loc}>
                                        {loc}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label>IP Address</label>
                            <input
                                type="text"
                                name="ipAddress"
                                value={formData.ipAddress}
                                onChange={handleChange}
                                placeholder="e.g., 192.168.1.100"
                            />
                        </div>

                        <div className="form-group checkbox-group">
                            <label className="checkbox-label">
                                <input
                                    type="checkbox"
                                    name="generateApiKey"
                                    checked={formData.generateApiKey}
                                    onChange={handleChange}
                                    disabled={!!editId}
                                />
                                <span>Auto-generate API Key</span>
                            </label>
                        </div>
                    </div>

                    <div className="form-actions">
                        <button type="button" className="btn-secondary" onClick={() => navigate('/devices')}>
                            Cancel
                        </button>
                        <button type="submit" className="btn-primary" disabled={loading}>
                            {loading ? (editId ? 'Updating...' : 'Registering...') : (editId ? 'Update Device' : 'Register Device')}
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
};