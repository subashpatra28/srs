// src/types/auth.types.ts

export interface User {
    id: string; 
    employeeId: string;
    email: string;
    name: string;
    role: "Admin" | "Manager" | "Employee";
}

export interface LoginCredentials {
    email: string;
    password: string;
    captchaToken: string;
    captchaPosition: number;
    mfaCode?: string;
}

export interface CaptchaChallenge {
    token: string;
    target: number;
}

export interface AuthSession {
    id: string;
    createdAt: string;
    lastSeenAt: string;
    expiresAt: string;
    ipAddress?: string | null;
    userAgent?: string | null;
}

export interface LoginResponse {
    token: string;
    refreshToken?: string;
    user: User;
}

export interface ForgotPasswordResponse {
    message: string;
    // _dummyToken?: string; // Only for demo purposes
}

export interface ResetPasswordResponse {
    message: string;
}

export interface ValidateTokenResponse {
    valid: boolean;
}

export interface LogoutResponse {
    message: string;
}

export interface AuthContextType {
    user: User | null;
    isAuthenticated: boolean;
    loading: boolean;
    error: string | null;
    login: (
        email: string,
        password: string,
        rememberMe?: boolean,
        captchaToken?: string,
        captchaPosition?: number,
        mfaCode?: string
    ) => Promise<{ success: boolean }>;
    logout: () => Promise<void>;
    setError: React.Dispatch<React.SetStateAction<string | null>>;
}

export interface LoginFormData {
    email: string;
    password: string;
}

export interface LoginFormErrors {
    email?: string;
    password?: string;
}

export interface ResetPasswordFormData {
    password: string;
    confirmPassword: string;
}

export interface ResetPasswordFormErrors {
    password?: string;
    confirmPassword?: string;
}

export interface DummyUser {
    id: number;
    email: string;
    password: string;
    name: string;
    role: "admin" | "user";
}
