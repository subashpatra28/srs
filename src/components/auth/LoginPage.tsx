// src/components/auth/LoginPage.tsx

import React, { useState, type FormEvent, type ChangeEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { FiMail, FiLock, FiEye, FiEyeOff, FiAlertCircle } from "react-icons/fi";
import axios from "axios";
import { useAuth } from "../../context/useAuth";
import AuthLayout from "./AuthLayout";
import SliderCaptcha from "../common/SliderCaptcha";
import { authService } from "../../services/authService";
import type { LoginFormData, LoginFormErrors } from "../../types/auth.types";
import "./LoginPage.css";
// import BugSquashCaptcha from "../common/BugSquashCaptcha";

const LoginPage: React.FC = () => {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [formData, setFormData] = useState<LoginFormData>({
        email: "",
        password: "",
    });
    const [rememberMe, setRememberMe] = useState<boolean>(false);
    const [showPassword, setShowPassword] = useState<boolean>(false);
    const [errors, setErrors] = useState<LoginFormErrors>({});
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [serverError, setServerError] = useState<string>("");
    const [isCaptchaVerified, setIsCaptchaVerified] = useState<boolean>(false);
    const [captchaError, setCaptchaError] = useState<string>("");
    const [captchaKey, setCaptchaKey] = useState<number>(0);
    const [captchaToken, setCaptchaToken] = useState<string>("");
    const [captchaTarget, setCaptchaTarget] = useState<number | null>(null);
    const [captchaPosition, setCaptchaPosition] = useState<number>(0);
    const [mfaCode, setMfaCode] = useState<string>("");
    const [mfaRequired, setMfaRequired] = useState<boolean>(false);

    const refreshCaptcha = React.useCallback(async (): Promise<void> => {
        setIsCaptchaVerified(false);
        setCaptchaPosition(0);
        setCaptchaToken("");
        setCaptchaTarget(null);
        setCaptchaError("");
        try {
            const challenge = await authService.captcha();
            setCaptchaToken(challenge.token);
            setCaptchaTarget(challenge.target);
        } catch {
            setCaptchaError("Could not reach the API. Start the backend and try again.");
        } finally {
            setCaptchaKey((key) => key + 1);
        }
    }, []);

    React.useEffect(() => {
        const timer = window.setTimeout(() => void refreshCaptcha(), 0);
        return () => window.clearTimeout(timer);
    }, [refreshCaptcha]);

    const validateForm = (): boolean => {
        const newErrors: LoginFormErrors = {};

        if (!formData.email) {
            newErrors.email = "Email is required";
        } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
            newErrors.email = "Please enter a valid email address";
        }

        if (!formData.password) {
            newErrors.password = "Password is required";
        } else if (formData.password.length < 6) {
            newErrors.password = "Password must be at least 6 characters";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleChange = (e: ChangeEvent<HTMLInputElement>): void => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));

        if (errors[name as keyof LoginFormErrors]) {
            setErrors((prev) => ({ ...prev, [name]: undefined }));
        }
        setServerError("");
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
        e.preventDefault();
        setServerError("");
        setCaptchaError("");

        const isFormValid = validateForm();

        if (!isCaptchaVerified || !captchaToken) {
            setCaptchaError("Please complete the security puzzle before continuing.");
        }

        if (!isFormValid || !isCaptchaVerified) return;

        setIsSubmitting(true);

        try {
            await login(formData.email, formData.password, rememberMe, captchaToken, captchaPosition, mfaCode);
            navigate("/dashboard", { replace: true });
        } catch (err) {
            const message =
                err instanceof Error ? err.message : "Login failed. Please try again.";
            const responseStatus = axios.isAxiosError(err) ? err.response?.status : undefined;
            if (responseStatus === 401 && message.toLowerCase().includes("mfa")) {
                setMfaRequired(true);
                setServerError("Enter the six-digit code from your authenticator app.");
            } else {
                setServerError(message);
            }
            void refreshCaptcha();
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <AuthLayout>
            <div className="login-page">
                <div className="auth-header">
                    <h2>Welcome back</h2>
                    <p>Sign in to your account to continue</p>
                </div>

                {serverError && (
                    <div className="alert alert-error">
                        <FiAlertCircle size={18} />
                        <span>{serverError}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="auth-form" noValidate>
                    <div className="form-group">
                        <label htmlFor="email">Email address</label>
                        <div className="input-with-icon">
                            <FiMail className="input-icon" />
                            <input
                                type="email"
                                id="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                className={errors.email ? "input-error" : ""}
                                placeholder="you@company.com"
                                autoComplete="email"
                                disabled={isSubmitting}
                            />
                        </div>
                        {errors.email && <span className="field-error">{errors.email}</span>}
                    </div>

                    {mfaRequired && (
                        <div className="form-group">
                            <label htmlFor="mfaCode">Authenticator code</label>
                            <input
                                id="mfaCode"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                value={mfaCode}
                                onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                placeholder="123456"
                                maxLength={6}
                                disabled={isSubmitting}
                            />
                        </div>
                    )}

                    <div className="form-group">
                        <label htmlFor="password">Password</label>
                        <div className="input-with-icon">
                            <FiLock className="input-icon" />
                            <input
                                type={showPassword ? "text" : "password"}
                                id="password"
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                className={errors.password ? "input-error" : ""}
                                placeholder="••••••••"
                                autoComplete="current-password"
                                disabled={isSubmitting}
                            />
                            <button
                                type="button"
                                className="password-toggle"
                                onClick={() => setShowPassword(!showPassword)}
                                tabIndex={-1}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                                {showPassword ? <FiEyeOff /> : <FiEye />}
                            </button>
                        </div>
                        {errors.password && (
                            <span className="field-error">{errors.password}</span>
                        )}
                    </div>

                    <div className="form-row">
                        <label className="checkbox-label">
                            <input
                                type="checkbox"
                                checked={rememberMe}
                                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                                    setRememberMe(e.target.checked)
                                }
                                disabled={isSubmitting}
                            />
                            <span>Remember me</span>
                        </label>

                        <Link to="/forgot-password" className="link">
                            Forgot password?
                        </Link>
                    </div>

                    <div className="form-group">
                        {captchaTarget !== null && <SliderCaptcha
                            key={captchaKey}
                            target={captchaTarget}
                            onRefresh={() => void refreshCaptcha()}
                            onVerify={(verified, position) => {
                                setIsCaptchaVerified(verified);
                                if (position !== undefined) setCaptchaPosition(position);
                                if (verified) setCaptchaError("");
                            }}
                        />}
                        {/* <BugSquashCaptcha
                            key={captchaKey}
                            targetSquashes={3}
                            timeLimitMs={8000}
                            onVerify={(verified) => {
                                setIsCaptchaVerified(verified);
                                if (verified) setCaptchaError("");
                            }}
                        /> */}
                        {captchaError && (
                            <span className="field-error">{captchaError}</span>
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
                                Signing in...
                            </>
                        ) : (
                            "Sign in"
                        )}
                    </button>
                </form>

                <div className="divider">
                    <span>Demo access</span>
                </div>

                <div className="demo-credentials-card">
                    <div className="demo-cred-row">
                        <span className="demo-cred-badge admin">Admin</span>
                        <code>admin@company.com / Admin@123</code>
                    </div>
                    <div className="demo-cred-row">
                        <span className="demo-cred-badge user">User</span>
                        <code>user@company.com / User@123</code>
                    </div>
                </div>
            </div>
        </AuthLayout>
    );
};

export default LoginPage;
