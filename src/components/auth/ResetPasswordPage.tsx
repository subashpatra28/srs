// src/components/auth/ResetPasswordPage.tsx

import React, { useState, useEffect,type FormEvent,type ChangeEvent } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { authService } from "../../services/authService";
import AuthLayout from "./AuthLayout";
import type {
    ResetPasswordFormData,
    ResetPasswordFormErrors,
} from "../../types/auth.types";

const ResetPasswordPage: React.FC = () => {
    const { token } = useParams<{ token: string }>();
    const navigate = useNavigate();

    const [formData, setFormData] = useState<ResetPasswordFormData>({
        password: "",
        confirmPassword: "",
    });
    const [errors, setErrors] = useState<ResetPasswordFormErrors>({});
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [isValidatingToken, setIsValidatingToken] = useState<boolean>(true);
    const [tokenValid, setTokenValid] = useState<boolean>(false);
    const [serverError, setServerError] = useState<string>("");
    const [isSuccess, setIsSuccess] = useState<boolean>(false);

    useEffect(() => {
        const checkToken = async (): Promise<void> => {
            if (!token) {
                setTokenValid(false);
                setServerError("No reset token provided.");
                setIsValidatingToken(false);
                return;
            }

            try {
                await authService.validateResetToken(token);
                setTokenValid(true);
            } catch (err) {
                setTokenValid(false);
                const message =
                    err instanceof Error ? err.message : "Invalid reset token.";
                setServerError(message);
            } finally {
                setIsValidatingToken(false);
            }
        };

        checkToken();
    }, [token]);

    const validatePasswordStrength = (password: string): string | null => {
        if (password.length < 8) {
            return "Password must be at least 8 characters";
        }
        if (!/[A-Z]/.test(password)) {
            return "Password must contain at least one uppercase letter";
        }
        if (!/[a-z]/.test(password)) {
            return "Password must contain at least one lowercase letter";
        }
        if (!/[0-9]/.test(password)) {
            return "Password must contain at least one number";
        }
        return null;
    };

    const validateForm = (): boolean => {
        const newErrors: ResetPasswordFormErrors = {};

        if (!formData.password) {
            newErrors.password = "Password is required";
        } else {
            const strengthError = validatePasswordStrength(formData.password);
            if (strengthError) {
                newErrors.password = strengthError;
            }
        }

        if (!formData.confirmPassword) {
            newErrors.confirmPassword = "Please confirm your password";
        } else if (formData.password !== formData.confirmPassword) {
            newErrors.confirmPassword = "Passwords do not match";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleChange = (e: ChangeEvent<HTMLInputElement>): void => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));

        if (errors[name as keyof ResetPasswordFormErrors]) {
            setErrors((prev) => ({ ...prev, [name]: undefined }));
        }
        setServerError("");
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
        e.preventDefault();
        setServerError("");

        if (!validateForm()) return;
        if (!token) return;

        setIsSubmitting(true);

        try {
            await authService.resetPassword(token, formData.password);
            setIsSuccess(true);

            setTimeout(() => {
                navigate("/login", { replace: true });
            }, 2500);
        } catch (err) {
            const message =
                err instanceof Error
                    ? err.message
                    : "Failed to reset password.";
            setServerError(message);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isValidatingToken) {
        return (
            <AuthLayout>
                <div className="auth-header">
                    <div className="spinner-large" />
                    <h2>Validating reset link...</h2>
                </div>
            </AuthLayout>
        );
    }

    if (!tokenValid) {
        return (
            <AuthLayout>
                <div className="auth-header">
                    <div className="error-icon">
                        <svg
                            width="48"
                            height="48"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#EF4444"
                            strokeWidth="2"
                        >
                            <circle cx="12" cy="12" r="10" />
                            <line x1="15" y1="9" x2="9" y2="15" />
                            <line x1="9" y1="9" x2="15" y2="15" />
                        </svg>
                    </div>
                    <h2>Invalid or expired link</h2>
                    <p>
                        {serverError || "This password reset link is no longer valid."}
                    </p>
                </div>

                <Link to="/forgot-password" className="btn btn-primary btn-block">
                    Request new reset link
                </Link>

                <div className="auth-footer">
                    <Link to="/login" className="link">
                        ← Back to login
                    </Link>
                </div>
            </AuthLayout>
        );
    }

    if (isSuccess) {
        return (
            <AuthLayout>
                <div className="auth-header">
                    <div className="success-icon">
                        <svg
                            width="48"
                            height="48"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#10B981"
                            strokeWidth="2"
                        >
                            <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                            <polyline points="22 4 12 14.01 9 11.01" />
                        </svg>
                    </div>
                    <h2>Password reset successful!</h2>
                    <p>Redirecting you to login...</p>
                </div>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout>
            <div className="auth-header">
                <h2>Reset your password</h2>
                <p>Please enter your new password below</p>
            </div>

            {serverError && (
                <div className="alert alert-error">
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                        <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                            clipRule="evenodd"
                        />
                    </svg>
                    {serverError}
                </div>
            )}

            <form onSubmit={handleSubmit} className="auth-form" noValidate>
                <div className="form-group">
                    <label htmlFor="password">New password</label>
                    <input
                        type="password"
                        id="password"
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        className={errors.password ? "input-error" : ""}
                        placeholder="••••••••"
                        autoComplete="new-password"
                        disabled={isSubmitting}
                    />
                    {errors.password && (
                        <span className="field-error">{errors.password}</span>
                    )}
                    <span className="field-hint">
                        Must be 8+ characters with uppercase, lowercase, and number
                    </span>
                </div>

                <div className="form-group">
                    <label htmlFor="confirmPassword">Confirm new password</label>
                    <input
                        type="password"
                        id="confirmPassword"
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        className={errors.confirmPassword ? "input-error" : ""}
                        placeholder="••••••••"
                        autoComplete="new-password"
                        disabled={isSubmitting}
                    />
                    {errors.confirmPassword && (
                        <span className="field-error">{errors.confirmPassword}</span>
                    )}
                </div>

                <button
                    type="submit"
                    className="btn btn-primary btn-block"
                    disabled={isSubmitting}
                >
                    {isSubmitting ? (
                        <>
                            <span className="spinner" />
                            Resetting...
                        </>
                    ) : (
                        "Reset password"
                    )}
                </button>
            </form>
        </AuthLayout>
    );
};

export default ResetPasswordPage;