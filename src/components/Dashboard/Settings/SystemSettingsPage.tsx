// src/components/Dashboard/Settings/SystemSettingsPage.tsx
import React, { useEffect, useState } from 'react';
import { settingsService, type Holiday } from '../../../services/settingsService';
import { SystemSettings, TimezoneOption, NotificationDelivery, DataResidency } from '../../../types/settings.types';
import './SystemSettingsPage.css';

export const SystemSettingsPage: React.FC = () => {
    const [settings, setSettings] = useState<SystemSettings | null>(null);
    const [timezones, setTimezones] = useState<TimezoneOption[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const [holidays, setHolidays] = useState<Holiday[]>([]);
    const [holidayDate, setHolidayDate] = useState('');
    const [holidayName, setHolidayName] = useState('');
    const [deliveryFailures, setDeliveryFailures] = useState<NotificationDelivery[]>([]);
    const [residency, setResidency] = useState<DataResidency | null>(null);

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            setError(null);

            try {
                // ✅ Use correct method names
                const [settingsData, timezoneData, holidayData, deliveryData, residencyData] = await Promise.all([
                    settingsService.getSettings(),
                    settingsService.getTimezones(), settingsService.getHolidays(),
                    settingsService.getNotificationDeliveries('failed'),
                    settingsService.getDataResidency(),
                ]);
                setSettings(settingsData);
                setTimezones(timezoneData);
                setHolidays(holidayData);
                setDeliveryFailures(deliveryData);
                setResidency(residencyData);
            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : 'Failed to load settings';
                console.error('Error loading settings:', err);
                setError(errorMessage);
                setMessage({ type: 'error', text: errorMessage });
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
            [name]:
                type === 'checkbox'
                    ? checked
                    : type === 'number'
                        ? Number(value)
                        : value,
        });

        // Clear message when user makes changes
        if (message) {
            setMessage(null);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!settings) return;

        // Validate settings
        if (!validateSettings(settings)) {
            setMessage({
                type: 'error',
                text: 'Please check your settings. Working hours end must be after start time.',
            });
            return;
        }

        setSaving(true);
        setMessage(null);
        setError(null);

        try {
            // ✅ Use correct method name
            const response = await settingsService.updateSettings(settings);
            if (response.success) {
                setMessage({
                    type: 'success',
                    text: response.message || 'Settings saved successfully',
                });
            } else {
                setMessage({
                    type: 'error',
                    text: response.message || 'Failed to save settings',
                });
            }
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to save settings';
            console.error('Error saving settings:', err);
            setMessage({ type: 'error', text: errorMessage });
        } finally {
            setSaving(false);
        }
    };

    const validateSettings = (settings: SystemSettings): boolean => {
        // Validate working hours
        if (settings.workingHoursStart >= settings.workingHoursEnd) {
            return false;
        }

        // Validate leave allocations are non-negative
        if (
            settings.annualLeaveAllocation < 0 ||
            settings.sickLeaveAllocation < 0 ||
            settings.casualLeaveAllocation < 0
        ) {
            return false;
        }

        // Validate thresholds
        if (settings.lateMarkThreshold < 0 || settings.halfDayThreshold <= 0) {
            return false;
        }

        return true;
    };

    const dismissMessage = () => {
        setMessage(null);
    };

    const addHoliday = async () => {
        if (!holidayDate || !holidayName.trim()) return;
        try {
            const holiday = await settingsService.createHoliday(holidayDate, holidayName.trim());
            setHolidays((current) => [...current, holiday].sort((a, b) => a.date.localeCompare(b.date)));
            setHolidayDate(''); setHolidayName('');
        } catch { setMessage({ type: 'error', text: 'Unable to add holiday.' }); }
    };

    if (loading) {
        return (
            <div className="system-settings-container">
                <div className="loading-state">Loading settings...</div>
            </div>
        );
    }

    if (error && !settings) {
        return (
            <div className="system-settings-container">
                <div className="error-state">
                    <p>Failed to load settings</p>
                    <p className="error-details">{error}</p>
                    <button
                        className="btn-secondary"
                        onClick={() => window.location.reload()}
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    if (!settings) {
        return (
            <div className="system-settings-container">
                <div className="error-state">Failed to load settings</div>
            </div>
        );
    }

    return (
        <div className="system-settings-container">
            <div className="page-header">
                <div>
                    <h2>System Settings</h2>
                    <p className="page-subtitle">Configure system-wide settings and policies</p>
                </div>
            </div>

            {message && (
                <div className={`message message-${message.type}`}>
                    <div className="message-content">
                        <span className="message-icon">
                            {message.type === 'success' ? '✅' : '⚠️'}
                        </span>
                        <span>{message.text}</span>
                    </div>
                    <button
                        className="message-close"
                        onClick={dismissMessage}
                        aria-label="Dismiss message"
                    >
                        ✕
                    </button>
                </div>
            )}

            <form onSubmit={handleSubmit} className="settings-form">
                {/* General Settings Section */}
                <div className="settings-section">
                    <div className="section-header">
                        <h3>General Settings</h3>
                        <p className="section-description">
                            Configure basic system parameters and working hours
                        </p>
                    </div>
                    <div className="section-body">
                        <div className="form-grid">
                            <div className="form-group">
                                <label htmlFor="workingHoursStart">
                                    Working Hours Start <span className="required">*</span>
                                </label>
                                <input
                                    id="workingHoursStart"
                                    type="time"
                                    name="workingHoursStart"
                                    value={settings.workingHoursStart}
                                    onChange={handleChange}
                                    required
                                />
                                <small>Time when working day begins</small>
                            </div>

                            <div className="form-group">
                                <label htmlFor="workingHoursEnd">
                                    Working Hours End <span className="required">*</span>
                                </label>
                                <input
                                    id="workingHoursEnd"
                                    type="time"
                                    name="workingHoursEnd"
                                    value={settings.workingHoursEnd}
                                    onChange={handleChange}
                                    required
                                />
                                <small>Time when working day ends</small>
                            </div>

                            <div className="form-group">
                                <label htmlFor="lateMarkThreshold">
                                    Late Mark Threshold (minutes)
                                    <span className="required">*</span>
                                </label>
                                <input
                                    id="lateMarkThreshold"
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
                                <label htmlFor="halfDayThreshold">
                                    Half-Day Threshold (hours)
                                    <span className="required">*</span>
                                </label>
                                <input
                                    id="halfDayThreshold"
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
                                <label htmlFor="timezone">
                                    System Timezone <span className="required">*</span>
                                </label>
                                <select
                                    id="timezone"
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
                                <small>Timezone for all system timestamps</small>
                            </div>

                            <div className="form-group">
                                <label htmlFor="weekStartDay">
                                    Week Start Day <span className="required">*</span>
                                </label>
                                <select
                                    id="weekStartDay"
                                    name="weekStartDay"
                                    value={settings.weekStartDay}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="Monday">Monday</option>
                                    <option value="Sunday">Sunday</option>
                                    <option value="Saturday">Saturday</option>
                                </select>
                                <small>First day of the work week</small>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Leave Settings Section */}
                <div className="settings-section">
                    <div className="section-header">
                        <h3>Leave Settings</h3>
                        <p className="section-description">
                            Configure leave allocations and overtime settings
                        </p>
                    </div>
                    <div className="section-body">
                        <div className="form-grid">
                            <div className="form-group">
                                <label htmlFor="annualLeaveAllocation">
                                    Annual Leave Allocation (days/year)
                                    <span className="required">*</span>
                                </label>
                                <input
                                    id="annualLeaveAllocation"
                                    type="number"
                                    name="annualLeaveAllocation"
                                    value={settings.annualLeaveAllocation}
                                    onChange={handleChange}
                                    min={0}
                                    max={60}
                                    required
                                />
                                <small>Annual leave days allocated per year</small>
                            </div>

                            <div className="form-group">
                                <label htmlFor="sickLeaveAllocation">
                                    Sick Leave Allocation (days/year)
                                    <span className="required">*</span>
                                </label>
                                <input
                                    id="sickLeaveAllocation"
                                    type="number"
                                    name="sickLeaveAllocation"
                                    value={settings.sickLeaveAllocation}
                                    onChange={handleChange}
                                    min={0}
                                    max={60}
                                    required
                                />
                                <small>Sick leave days allocated per year</small>
                            </div>

                            <div className="form-group">
                                <label htmlFor="casualLeaveAllocation">
                                    Casual Leave Allocation (days/year)
                                    <span className="required">*</span>
                                </label>
                                <input
                                    id="casualLeaveAllocation"
                                    type="number"
                                    name="casualLeaveAllocation"
                                    value={settings.casualLeaveAllocation}
                                    onChange={handleChange}
                                    min={0}
                                    max={60}
                                    required
                                />
                                <small>Casual leave days allocated per year</small>
                            </div>

                            <div className="form-group">
                                <label htmlFor="overtimeRate">
                                    Overtime Rate (multiplier)
                                    <span className="required">*</span>
                                </label>
                                <input
                                    id="overtimeRate"
                                    type="number"
                                    name="overtimeRate"
                                    value={settings.overtimeRate}
                                    onChange={handleChange}
                                    min={1}
                                    max={3}
                                    step={0.5}
                                    required
                                />
                                <small>e.g., 1.5 = 1.5x regular pay for overtime</small>
                            </div>

                            <div className="form-group">
                                <label htmlFor="leaveApprovalLevels">Leave Approval Levels</label>
                                <select id="leaveApprovalLevels" name="leaveApprovalLevels" value={settings.leaveApprovalLevels ?? 1} onChange={handleChange}>
                                    <option value={1}>One level — manager/admin</option>
                                    <option value={2}>Two levels — manager then HR/Admin</option>
                                </select>
                                <small>Two-level approval stages manager decisions before final HR/Admin approval.</small>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="settings-section">
                    <div className="section-header"><h3>Failed Notification Deliveries</h3><p className="section-description">Recent SMS and push failures; message bodies are never displayed here.</p></div>
                    <div className="section-body">
                        {deliveryFailures.length === 0 ? <p>No failed SMS or push deliveries.</p> : deliveryFailures.slice(0, 10).map((delivery) => <div className="holiday-row" key={delivery.id}><span>{delivery.channel.toUpperCase()} · {delivery.provider} · {delivery.error || 'Failed'} · attempts: {delivery.attemptCount}</span></div>)}
                    </div>
                </div>

                <div className="settings-section">
                    <div className="section-header"><h3>Data Residency</h3><p className="section-description">Deployment region declared by the platform configuration.</p></div>
                    <div className="section-body"><p><strong>{residency?.region || 'Unspecified'}</strong> — {residency?.configured ? 'configured' : 'not configured'} · policy: {residency?.policyStatus || 'unapproved'}</p><small>{residency?.enforcement || 'Infrastructure placement review required.'}</small></div>
                </div>

                {/* Notification Settings Section */}
                <div className="settings-section">
                    <div className="section-header"><h3>Holiday Calendar</h3><p className="section-description">Manage non-working dates used by attendance classification.</p></div>
                    <div className="section-body holiday-manager">
                        <div className="holiday-entry"><input type="date" value={holidayDate} onChange={(e) => setHolidayDate(e.target.value)} aria-label="Holiday date" /><input value={holidayName} onChange={(e) => setHolidayName(e.target.value)} placeholder="Holiday name" aria-label="Holiday name" /><button type="button" className="btn-secondary" onClick={() => void addHoliday()}>Add holiday</button></div>
                        {holidays.map((holiday) => <div className="holiday-row" key={holiday.id}><span>{holiday.date} — {holiday.name}</span><button type="button" className="btn-secondary" onClick={() => void settingsService.deleteHoliday(holiday.id).then(() => setHolidays((current) => current.filter((item) => item.id !== holiday.id)))}>Remove</button></div>)}
                    </div>
                </div>

                {/* Notification Settings Section */}
                <div className="settings-section">
                    <div className="section-header">
                        <h3>Notification & Feature Settings</h3>
                        <p className="section-description">
                            Enable or disable system features and notifications
                        </p>
                    </div>
                    <div className="section-body">
                        <div className="form-group checkbox-group">
                            <label
                                className="checkbox-label"
                                htmlFor="emailNotificationsEnabled"
                            >
                                <input
                                    id="emailNotificationsEnabled"
                                    type="checkbox"
                                    name="emailNotificationsEnabled"
                                    checked={settings.emailNotificationsEnabled}
                                    onChange={handleChange}
                                />
                                <div className="checkbox-content">
                                    <span className="checkbox-title">
                                        Enable Email Notifications
                                    </span>
                                    <small className="checkbox-description">
                                        Send email notifications for leave approvals, attendance
                                        alerts, and system events
                                    </small>
                                </div>
                            </label>
                        </div>

                        <div className="form-group checkbox-group">
                            <label
                                className="checkbox-label"
                                htmlFor="overtimeEnabled"
                            >
                                <input
                                    id="overtimeEnabled"
                                    type="checkbox"
                                    name="overtimeEnabled"
                                    checked={settings.overtimeEnabled}
                                    onChange={handleChange}
                                />
                                <div className="checkbox-content">
                                    <span className="checkbox-title">
                                        Enable Overtime Tracking
                                    </span>
                                    <small className="checkbox-description">
                                        Track and calculate overtime hours for employees working
                                        beyond standard working hours
                                    </small>
                                </div>
                            </label>
                        </div>
                    </div>
                </div>

                {/* Save Button */}
                <div className="form-actions">
                    <button
                        type="submit"
                        className="btn-primary"
                        disabled={saving}
                        title={saving ? 'Saving settings...' : 'Save all settings'}
                    >
                        {saving ? 'Saving...' : '💾 Save Settings'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default SystemSettingsPage;
