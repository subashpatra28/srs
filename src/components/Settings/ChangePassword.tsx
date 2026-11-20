// src/pages/Settings/ChangePassword.tsx

import { useState, useMemo, useEffect } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiLock, FiEye, FiEyeOff, FiCheck, FiMonitor } from 'react-icons/fi';
import axios from 'axios';
import { authService } from '../../services/authService';
import './ChangePassword.css';
import type { AuthSession } from '../../types/auth.types';

type StrengthLevel = 'weak' | 'medium' | 'strong' | 'very-strong';

const getPasswordStrength = (password: string): { level: StrengthLevel; score: number; label: string } => {
    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (score <= 2) return { level: 'weak', score, label: 'Weak' };
    if (score <= 3) return { level: 'medium', score, label: 'Medium' };
    if (score <= 5) return { level: 'strong', score, label: 'Strong' };
    return { level: 'very-strong', score, label: 'Very Strong' };
};

const ChangePassword = () => {
    const navigate = useNavigate();

    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showOld, setShowOld] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [successMsg, setSuccessMsg] = useState('');
    const [sessions, setSessions] = useState<AuthSession[]>([]);
    const [sessionError, setSessionError] = useState('');

    const strength = useMemo(() => getPasswordStrength(newPassword), [newPassword]);

    useEffect(() => {
        void authService.sessions().then(setSessions).catch(() => setSessionError('Unable to load active sessions.'));
    }, []);

    const revokeSession = async (sessionId: string): Promise<void> => {
        try {
            await authService.revokeSession(sessionId);
            setSessions((current) => current.filter((session) => session.id !== sessionId));
        } catch {
            setSessionError('Unable to revoke this session.');
        }
    };

    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};
        if (!oldPassword) newErrors.oldPassword = 'Current password is required';

        if (!newPassword) {
            newErrors.newPassword = 'New password is required';
        } else if (newPassword.length < 8) {
            newErrors.newPassword = 'Password must be at least 8 characters';
        } else if (strength.level === 'weak') {
            newErrors.newPassword = 'Password is too weak';
        }

        if (oldPassword && newPassword && oldPassword === newPassword) {
            newErrors.newPassword = 'New password must be different from current password';
        }

        if (!confirmPassword) {
            newErrors.confirmPassword = 'Please confirm your new password';
        } else if (newPassword !== confirmPassword) {
            newErrors.confirmPassword = 'Passwords do not match';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setSuccessMsg('');
        if (!validate()) return;

        setIsSubmitting(true);
        try {
            await authService.changePassword(oldPassword, newPassword);
            setSuccessMsg('Password changed successfully!');
            setOldPassword('');
            setNewPassword('');
            setConfirmPassword('');
            setTimeout(() => navigate('/profile'), 1500);
        } catch (error) {
            const message = axios.isAxiosError(error)
                ? error.response?.data?.detail || 'Failed to change password. Please try again.'
                : 'Failed to change password. Please try again.';
            setErrors({ submit: message });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="change-password-page">
            <div className="page-header">
                <h2>Change Password</h2>
                <p>Update your account password</p>
            </div>

            <form className="password-card" onSubmit={handleSubmit}>
                <div className="form-group">
                    <label htmlFor="oldPassword">Current Password</label>
                    <div className="password-input-wrapper">
                        <FiLock className="input-icon" />
                        <input
                            id="oldPassword"
                            type={showOld ? 'text' : 'password'}
                            value={oldPassword}
                            onChange={(e) => setOldPassword(e.target.value)}
                            className={errors.oldPassword ? 'input-error' : ''}
                            placeholder="Enter current password"
                        />
                        <button type="button" className="toggle-visibility" onClick={() => setShowOld(!showOld)}>
                            {showOld ? <FiEyeOff /> : <FiEye />}
                        </button>
                    </div>
                    {errors.oldPassword && <span className="error-text">{errors.oldPassword}</span>}
                </div>

                <div className="form-group">
                    <label htmlFor="newPassword">New Password</label>
                    <div className="password-input-wrapper">
                        <FiLock className="input-icon" />
                        <input
                            id="newPassword"
                            type={showNew ? 'text' : 'password'}
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            className={errors.newPassword ? 'input-error' : ''}
                            placeholder="Enter new password"
                        />
                        <button type="button" className="toggle-visibility" onClick={() => setShowNew(!showNew)}>
                            {showNew ? <FiEyeOff /> : <FiEye />}
                        </button>
                    </div>
                    {errors.newPassword && <span className="error-text">{errors.newPassword}</span>}

                    {newPassword && (
                        <div className="strength-indicator">
                            <div className="strength-bar-track">
                                <div
                                    className={`strength-bar-fill strength-${strength.level}`}
                                    style={{ width: `${(strength.score / 6) * 100}%` }}
                                />
                            </div>
                            <span className={`strength-label strength-${strength.level}`}>{strength.label}</span>
                        </div>
                    )}

                    <ul className="password-requirements">
                        <li className={newPassword.length >= 8 ? 'met' : ''}>
                            {newPassword.length >= 8 && <FiCheck />} At least 8 characters
                        </li>
                        <li className={/[A-Z]/.test(newPassword) ? 'met' : ''}>
                            {/[A-Z]/.test(newPassword) && <FiCheck />} One uppercase letter
                        </li>
                        <li className={/[0-9]/.test(newPassword) ? 'met' : ''}>
                            {/[0-9]/.test(newPassword) && <FiCheck />} One number
                        </li>
                        <li className={/[^A-Za-z0-9]/.test(newPassword) ? 'met' : ''}>
                            {/[^A-Za-z0-9]/.test(newPassword) && <FiCheck />} One special character
                        </li>
                    </ul>
                </div>

                <div className="form-group">
                    <label htmlFor="confirmPassword">Confirm New Password</label>
                    <div className="password-input-wrapper">
                        <FiLock className="input-icon" />
                        <input
                            id="confirmPassword"
                            type={showConfirm ? 'text' : 'password'}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className={errors.confirmPassword ? 'input-error' : ''}
                            placeholder="Confirm new password"
                        />
                        <button type="button" className="toggle-visibility" onClick={() => setShowConfirm(!showConfirm)}>
                            {showConfirm ? <FiEyeOff /> : <FiEye />}
                        </button>
                    </div>
                    {errors.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
                </div>

                {errors.submit && <div className="form-error-banner">{errors.submit}</div>}
                {successMsg && <div className="form-success-banner">{successMsg}</div>}

                <div className="form-actions">
                    <button type="button" className="btn-cancel" onClick={() => navigate('/profile')}>
                        Cancel
                    </button>
                    <button type="submit" className="btn-save" disabled={isSubmitting}>
                        {isSubmitting ? 'Updating...' : 'Submit'}
                    </button>
                </div>
            </form>
            <section className="sessions-card" aria-labelledby="active-sessions-heading">
                <h3 id="active-sessions-heading">Active sessions</h3>
                <p>Review devices currently signed in to your account.</p>
                {sessionError && <div className="form-error-banner">{sessionError}</div>}
                {sessions.length === 0 && !sessionError && <span className="session-empty">No active sessions found.</span>}
                {sessions.map((session) => (
                    <div className="session-row" key={session.id}>
                        <FiMonitor aria-hidden="true" />
                        <div className="session-details">
                            <strong>{session.userAgent || 'Unknown device'}</strong>
                            <span>{session.ipAddress || 'Unknown IP'} · Last seen {new Date(session.lastSeenAt).toLocaleString()}</span>
                        </div>
                        <button type="button" className="btn-cancel" onClick={() => void revokeSession(session.id)}>Revoke</button>
                    </div>
                ))}
            </section>
        </div>
    );
};

export default ChangePassword;
