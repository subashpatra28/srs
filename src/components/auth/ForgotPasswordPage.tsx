// src/components/auth/ForgotPasswordPage.tsx

import React, { useState, FormEvent, ChangeEvent } from "react";
import { Link } from "react-router-dom";
import { authService } from "../../services/authService";
import AuthLayout from "./AuthLayout";
import SliderCaptcha from "../common/SliderCaptcha";

const ForgotPasswordPage: React.FC = () => {
    const [email, setEmail] = useState<string>("");
    const [error, setError] = useState<string>("");
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [isSuccess, setIsSuccess] = useState<boolean>(false);
    const [captchaToken, setCaptchaToken] = useState<string>("");
    const [captchaTarget, setCaptchaTarget] = useState<number | null>(null);
    const [captchaPosition, setCaptchaPosition] = useState<number>(0);
    const [captchaVerified, setCaptchaVerified] = useState<boolean>(false);
    const [captchaKey, setCaptchaKey] = useState<number>(0);

    const refreshCaptcha = React.useCallback(async (): Promise<void> => {
        setCaptchaVerified(false);
        setCaptchaPosition(0);
        setCaptchaToken("");
        setCaptchaTarget(null);
        setError("");
        try {
            const challenge = await authService.captcha();
            setCaptchaToken(challenge.token);
            setCaptchaTarget(challenge.target);
        } catch {
            setError("Could not load the security check. Please try again.");
        } finally {
            setCaptchaKey((key) => key + 1);
        }
    }, []);

    React.useEffect(() => {
        const timer = window.setTimeout(() => void refreshCaptcha(), 0);
        return () => window.clearTimeout(timer);
    }, [refreshCaptcha]);

    const validateEmail = (): boolean => {
        if (!email) {
            setError("Email is required");
            return false;
        }
        if (!/\S+@\S+\.\S+/.test(email)) {
            setError("Please enter a valid email address");
            return false;
        }
        return true;
    };

    const handleChange = (e: ChangeEvent<HTMLInputElement>): void => {
        setEmail(e.target.value);
        if (error) setError("");
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
        e.preventDefault();
        setError("");

        if (!validateEmail()) return;
        if (!captchaVerified || !captchaToken) {
            setError("Please complete the security check");
            return;
        }

        setIsSubmitting(true);

        try {
            await authService.forgotPassword(email, captchaToken, captchaPosition);
            setIsSuccess(true);
        } catch (err) {
            // Log internally for debugging; never show raw error details to the user
            console.error("Forgot password error:", err);
            setError("Something went wrong. Please try again later.");
            void refreshCaptcha();
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isSuccess) {
        return (
            <AuthLayout>
                <div className="auth-header">
                    <div className="success-icon">
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2">
                            <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                            <polyline points="22 4 12 14.01 9 11.01" />
                        </svg>
                    </div>
                    <h2>Check your email</h2>
                    <p>
                        If an account exists for <strong>{email}</strong>, we've sent a
                        password reset link to that address.
                    </p>
                </div>

                <div className="auth-footer">
                    <Link to="/login" className="link">
                        ← Back to login
                    </Link>
                </div>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout>
            <div className="auth-header">
                <h2>Forgot password?</h2>
                <p>
                    Enter your email address and we'll send you a link to reset your
                    password
                </p>
            </div>

            {error && (
                <div className="alert alert-error">
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                        <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                            clipRule="evenodd"
                        />
                    </svg>
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="auth-form" noValidate>
                <div className="form-group">
                    <label htmlFor="email">Email address</label>
                    <input
                        type="email"
                        id="email"
                        name="email"
                        value={email}
                        onChange={handleChange}
                        className={error ? "input-error" : ""}
                        placeholder="you@company.com"
                        autoComplete="email"
                        disabled={isSubmitting}
                    />
                </div>

                {captchaTarget !== null && (
                    <SliderCaptcha
                        key={captchaKey}
                        target={captchaTarget}
                        onRefresh={() => void refreshCaptcha()}
                        onVerify={(verified, position) => {
                            setCaptchaVerified(verified);
                            if (position !== undefined) setCaptchaPosition(position);
                        }}
                    />
                )}

                <button
                    type="submit"
                    className="btn btn-primary btn-block"
                    disabled={isSubmitting}
                >
                    {isSubmitting ? (
                        <>
                            <span className="spinner" />
                            Sending...
                        </>
                    ) : (
                        "Send reset link"
                    )}
                </button>
            </form>

            <div className="auth-footer">
                <Link to="/login" className="link">
                    ← Back to login
                </Link>
            </div>
        </AuthLayout>
    );
};

export default ForgotPasswordPage;
