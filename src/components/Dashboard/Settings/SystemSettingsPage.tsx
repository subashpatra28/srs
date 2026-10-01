// src/components/Dashboard/Settings/SystemSettingsPage.tsx
import React, { useEffect, useState } from 'react';
import { settingsService } from '../../../services/settingsService';
import { SystemSettings, TimezoneOption } from '../../../types/settings.types';
import './SystemSettingsPage.css';

export const SystemSettingsPage: React.FC = () => {
    const [settings, setSettings] = useState<SystemSettings | null>(null);
    const [timezones, setTimezones] = useState<TimezoneOption[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            try {
                const [settingsData, timezoneData] = await Promise.all([
                    settingsService.getSettings(),
                    settingsService.getTimezones(),
                ]);
                setSettings(settingsData);
                setTimezones(timezoneData);
            } catch (error) {
                console.error('Error loading settings:', error);
                setMessage({ type: 'error', text: 'Failed to load settings' });
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, []);

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => {
        if (!settings) return;
        const { name, value, type } = e.target;
        const checked = (e.target as HTMLInputElement).checked;

        setSettings({
            ...settings,
            [name]: type === 'checkbox' ? checked : type === 'number' ? Number(value) : value,
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!settings) return;

        setSaving(true);
        setMessage(null);
        try {
            const response = await settingsService.updateSettings(settings);
            if (response.success) {
                setMessage({ type: 'success', text: response.message || 'Settings saved successfully' });
            } else {
                setMessage({ type: 'error', text: response.message || 'Failed to save settings' });
            }
        } catch (error) {
            console.error('Error saving settings:', error);
            setMessage({ type: 'error', text: 'Failed to save settings' });
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="loading-state">Loading settings...</div>;
    }

    if (!settings) {
        return <div className="error-state">Failed to load settings</div>;
    }

    return (
        <div className="system-settings-container">
            <div className="page-header">
                <h2>System Settings</h2>
            </div>

            {message && (
                <div className={`message ${message.type}`}>
                    {message.type === 'success' && '✅'} {message.text}
                </div>
            )}

            <form onSubmit={handleSubmit} className="settings-form">
                {/* General Settings Section */}
                <div className="settings-section">
                    <div className="section-header">
                        <h3>General Settings</h3>
                    </div>
                    <div className="section-body">
                        <div className="form-grid">
                            <div className="form-group">
                                <label>Working Hours Start</label>
                                <input
                                    type="time"
                                    name="workingHoursStart"
                                    value={settings.workingHoursStart}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Working Hours End</label>
                                <input
                                    type="time"
                                    name="workingHoursEnd"
                                    value={settings.workingHoursEnd}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Late Mark Threshold (minutes)</label>
                                <input
                                    type="number"
                                    name="lateMarkThreshold"
                                    value={settings.lateMarkThreshold}
                                    onChange={handleChange}
                                    min={0}
                                    max={120}
                                    required
                                />
                                <small>Employees marked late after this many minutes</small>
                            </div>

                            <div className="form-group">
                                <label>Half-Day Threshold (hours)</label>
                                <input
                                    type="number"
                                    name="halfDayThreshold"
                                    value={settings.halfDayThreshold}
                                    onChange={handleChange}
                                    min={1}
                                    max={8}
                                    step={0.5}
                                    required
                                />
                                <small>Hours below this considered half-day</small>
                            </div>

                            <div className="form-group">
                                <label>System Timezone</label>
                                <select
                                    name="timezone"
                                    value={settings.timezone}
                                    onChange={handleChange}
                                    required
                                >
                                    {timezones.map((tz) => (
                                        <option key={tz.value} value={tz.value}>
                                            {tz.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Week Start Day</label>
                                <select
                                    name="weekStartDay"
                                    value={settings.weekStartDay}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="Monday">Monday</option>
                                    <option value="Sunday">Sunday</option>
                                    <option value="Saturday">Saturday</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Leave Settings Section */}
                <div className="settings-section">
                    <div className="section-header">
                        <h3>Leave Settings</h3>
                    </div>
                    <div className="section-body">
                        <div className="form-grid">
                            <div className="form-group">
                                <label>Annual Leave Allocation (days/year)</label>
                                <input
                                    type="number"
                                    name="annualLeaveAllocation"
                                    value={settings.annualLeaveAllocation}
                                    onChange={handleChange}
                                    min={0}
                                    max={60}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Sick Leave Allocation (days/year)</label>
                                <input
                                    type="number"
                                    name="sickLeaveAllocation"
                                    value={settings.sickLeaveAllocation}
                                    onChange={handleChange}
                                    min={0}
                                    max={60}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Casual Leave Allocation (days/year)</label>
                                <input
                                    type="number"
                                    name="casualLeaveAllocation"
                                    value={settings.casualLeaveAllocation}
                                    onChange={handleChange}
                                    min={0}
                                    max={60}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Overtime Rate (multiplier)</label>
                                <input
                                    type="number"
                                    name="overtimeRate"
                                    value={settings.overtimeRate}
                                    onChange={handleChange}
                                    min={1}
                                    max={3}
                                    step={0.5}
                                    required
                                />
                                <small>e.g., 1.5 = 1.5x regular pay</small>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Notification Settings Section */}
                <div className="settings-section">
                    <div className="section-header">
                        <h3>Notification Settings</h3>
                    </div>
                    <div className="section-body">
                        <div className="form-group checkbox-group">
                            <label className="checkbox-label">
                                <input
                                    type="checkbox"
                                    name="emailNotificationsEnabled"
                                    checked={settings.emailNotificationsEnabled}
                                    onChange={handleChange}
                                />
                                <div className="checkbox-content">
                                    <span>Enable Email Notifications</span>
                                    <small>Send email notifications for leave approvals, attendance alerts, etc.</small>
                                </div>
                            </label>
                        </div>

                        <div className="form-group checkbox-group">
                            <label className="checkbox-label">
                                <input
                                    type="checkbox"
                                    name="overtimeEnabled"
                                    checked={settings.overtimeEnabled}
                                    onChange={handleChange}
                                />
                                <div className="checkbox-content">
                                    <span>Enable Overtime Tracking</span>
                                    <small>Track and calculate overtime hours for employees</small>
                                </div>
                            </label>
                        </div>
                    </div>
                </div>

                {/* Save Button */}
                <div className="form-actions">
                    <button type="submit" className="btn-primary" disabled={saving}>
                        {saving ? 'Saving...' : 'Save Settings'}
                    </button>
                </div>
            </form>
        </div>
    );
};