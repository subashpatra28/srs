// // src/services/authService.ts

// import type {
//     DummyUser,
//     LoginResponse,
//     ForgotPasswordResponse,
//     ResetPasswordResponse,
//     ValidateTokenResponse,
//     LogoutResponse,
//     User,
// } from "../types/auth.types";

// // ==========================================
// // DUMMY AUTH SERVICE
// // Replace these functions with real API calls later
// // Example: axios.post('/api/auth/login', credentials)
// // ==========================================

// const DUMMY_USERS: DummyUser[] = [
//     {
//         id: 1,
//         email: "admin@company.com",
//         password: "Admin@123",
//         name: "Admin User",
//         role: "admin",
//     },
//     {
//         id: 2,
//         email: "user@company.com",
//         password: "User@123",
//         name: "Test User",
//         role: "user",
//     },
// ];

// const DUMMY_RESET_TOKENS = new Map<string, string>(); // token -> email mapping

// // Simulate network delay
// const simulateDelay = (ms: number = 800): Promise<void> =>
//     new Promise((resolve) => setTimeout(resolve, ms));

// // Generate a dummy JWT-like token
// const generateDummyToken = (user: DummyUser): string => {
//     return btoa(
//         JSON.stringify({
//             userId: user.id,
//             email: user.email,
//             exp: Date.now() + 1000 * 60 * 60 * 24, // 24 hours
//         })
//     );
// };

// export const authService = {
//     /**
//      * Login user
//      * TODO: Replace with actual API call
//      * POST /api/auth/login
//      */
//     login: async (email: string, password: string): Promise<LoginResponse> => {
//         await simulateDelay();

//         const user = DUMMY_USERS.find(
//             (u) => u.email.toLowerCase() === email.toLowerCase()
//         );

//         if (!user) {
//             throw new Error("No account found with this email address.");
//         }

//         if (user.password !== password) {
//             throw new Error("Incorrect password. Please try again.");
//         }

//         const token = generateDummyToken(user);
//         const userData: User = {
//             id: user.id,
//             email: user.email,
//             name: user.name,
//             role: user.role,
//         };

//         return {
//             token,
//             user: userData,
//         };
//     },

//     /**
//      * Request password reset
//      * TODO: Replace with actual API call
//      * POST /api/auth/forgot-password
//      */
//     forgotPassword: async (email: string): Promise<ForgotPasswordResponse> => {
//         await simulateDelay();

//         const user = DUMMY_USERS.find(
//             (u) => u.email.toLowerCase() === email.toLowerCase()
//         );

//         // Generate token regardless, but DO NOT reveal whether user exists
//         if (user) {
//             const resetToken = btoa(`${email}-${Date.now()}`);
//             DUMMY_RESET_TOKENS.set(resetToken, email);

//             // Simulate sending an email — in production this goes through
//             // a real email service (SendGrid, SES, etc.) and NEVER touches
//             // the HTTP response back to the browser.
//             console.log(`[DUMMY EMAIL] To: ${email}`);
//             console.log(`[DUMMY EMAIL] Reset link: http://localhost:5173/reset-password/${resetToken}`);
//         }

//         // Always return the same generic message —
//         // whether the email exists or not — to prevent user enumeration
//         return {
//             message:
//                 "If an account with that email exists, a password reset link has been sent.",
//         };
//     },

//     /**
//      * Reset password with token
//      * TODO: Replace with actual API call
//      * POST /api/auth/reset-password/:token
//      */
//     resetPassword: async (
//         token: string,
//         newPassword: string
//     ): Promise<ResetPasswordResponse> => {
//         await simulateDelay();

//         if (!token || token.length < 10) {
//             throw new Error("Invalid or expired reset token.");
//         }

//         console.log(`[DUMMY] Password reset successful for token: ${token}`);
//         console.log(`[DUMMY] New password set to: ${newPassword}`);

//         return {
//             message: "Password has been reset successfully.",
//         };
//     },

//     /**
//      * Validate reset token
//      * TODO: Replace with actual API call
//      * GET /api/auth/validate-reset-token/:token
//      */
//     validateResetToken: async (
//         token: string
//     ): Promise<ValidateTokenResponse> => {
//         await simulateDelay(400);

//         if (!token || token.length < 10) {
//             throw new Error("Invalid or expired reset token.");
//         }

//         return { valid: true };
//     },

//     /**
//      * Logout user
//      * TODO: Replace with actual API call if needed
//      * POST /api/auth/logout
//      */
//     logout: async (): Promise<LogoutResponse> => {
//         await simulateDelay(300);
//         return { message: "Logged out successfully." };
//     },
// };
import axios from "axios";
import type {
    LoginCredentials, LoginResponse, ForgotPasswordResponse, CaptchaChallenge,
    ResetPasswordResponse, ValidateTokenResponse, LogoutResponse, User, AuthSession
} from "../types/auth.types";
import { tokenStore } from "./tokenStore";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

export const authService = {
    captcha: async (): Promise<CaptchaChallenge> => {
        const res = await axios.get(`${API_BASE}/auth/captcha`);
        return res.data;
    },
    login: async (credentials: LoginCredentials): Promise<LoginResponse> => {
        const res = await axios.post(`${API_BASE}/auth/login`, credentials, { withCredentials: true });
        tokenStore.set(res.data.token);
        localStorage.setItem("user", JSON.stringify(res.data.user));
        return res.data;
    },
    getCurrentUser: async (): Promise<User> => {
        const token = tokenStore.get();
        const res = await axios.get(`${API_BASE}/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
        return res.data;
    },
    changePassword: async (currentPassword: string, newPassword: string): Promise<{ message: string }> => {
        const token = tokenStore.get();
        const res = await axios.post(`${API_BASE}/auth/change-password`, { currentPassword, newPassword }, {
            headers: { Authorization: `Bearer ${token}` },
        });
        return res.data;
    },
    sessions: async (): Promise<AuthSession[]> => {
        const token = tokenStore.get();
        const res = await axios.get(`${API_BASE}/auth/sessions`, { headers: { Authorization: `Bearer ${token}` } });
        return res.data;
    },
    revokeSession: async (sessionId: string): Promise<void> => {
        const token = tokenStore.get();
        await axios.delete(`${API_BASE}/auth/sessions/${sessionId}`, { headers: { Authorization: `Bearer ${token}` } });
    },
    refresh: async (): Promise<LoginResponse> => {
        const res = await axios.post(`${API_BASE}/auth/refresh`, {}, { withCredentials: true });
        tokenStore.set(res.data.token);
        return res.data;
    },
    forgotPassword: async (email: string, captchaToken: string, captchaPosition: number): Promise<ForgotPasswordResponse> => {
        const res = await axios.post(`${API_BASE}/auth/forgot-password`, { email, captchaToken, captchaPosition });
        return res.data;
    },
    resetPassword: async (token: string, password: string): Promise<ResetPasswordResponse> => {
        const res = await axios.post(`${API_BASE}/auth/reset-password`, { token, password });
        return res.data;
    },
    validateToken: async (token: string): Promise<ValidateTokenResponse> => {
        const res = await axios.post(`${API_BASE}/auth/validate-token`, null, { params: { token } });
        return res.data;
    },
    logout: async (): Promise<LogoutResponse> => {
        const token = tokenStore.get();
        if (token) {
            await axios.post(`${API_BASE}/auth/logout`, null, {
                headers: { Authorization: `Bearer ${token}` },
                withCredentials: true,
            });
        }
        tokenStore.clear();
        localStorage.removeItem("user");
        return { message: "Logged out" };
    },
};
