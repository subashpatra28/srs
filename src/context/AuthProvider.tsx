import React, { useState, useEffect, type ReactNode } from "react";
import { authService } from "../services/authService";
import type { User, AuthContextType } from "../types/auth.types";
import { AuthContext } from "./AuthContext";
import { tokenStore } from "../services/tokenStore";

// Keep storage keys aligned with the Axios service modules and authService.
const USER_KEY = "user";

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const initAuth = async (): Promise<void> => {
            try {
                const storedUser = localStorage.getItem(USER_KEY);
                if (storedUser) setUser(JSON.parse(storedUser) as User);
                const { user: refreshedUser } = await authService.refresh();
                    setUser(refreshedUser);
                    localStorage.setItem(USER_KEY, JSON.stringify(refreshedUser));
            } catch {
                    tokenStore.clear();
                    localStorage.removeItem(USER_KEY);
                    setUser(null);
            } finally {
                setLoading(false);
            }
        };

        void initAuth();
    }, []);

    const login = async (
        email: string,
        password: string,
        rememberMe: boolean = false,
        captchaToken: string = "",
        captchaPosition: number = 0,
        mfaCode: string = ""
    ): Promise<{ success: boolean }> => {
        setError(null);
        try {
            const { token, user: userData } = await authService.login({ email, password, captchaToken, captchaPosition, mfaCode: mfaCode || undefined });

            tokenStore.set(token);
            localStorage.setItem(USER_KEY, JSON.stringify(userData));

            if (rememberMe) {
                localStorage.setItem("remember_me", "true");
            }

            setUser(userData);
            return { success: true };
        } catch (err) {
            const message =
                err instanceof Error ? err.message : "Login failed. Please try again.";
            setError(message);
            throw err;
        }
    };

    const logout = async (): Promise<void> => {
        try {
            await authService.logout();
        } catch (err) {
            console.error("Logout error:", err);
        } finally {
            tokenStore.clear();
            localStorage.removeItem(USER_KEY);
            localStorage.removeItem("remember_me");
            setUser(null);
        }
    };

    const value: AuthContextType = {
        user,
        isAuthenticated: !!user,
        loading,
        error,
        login,
        logout,
        setError,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
