import React, { useState, useEffect, type ReactNode } from "react";
import { authService } from "../services/authService";
import type { User, AuthContextType } from "../types/auth.types";
import { AuthContext } from "./AuthContext";

// Keep storage keys aligned with the Axios service modules and authService.
const TOKEN_KEY = "token";
const USER_KEY = "user";

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const initAuth = (): void => {
            try {
                const storedToken = localStorage.getItem(TOKEN_KEY);
                const storedUser = localStorage.getItem(USER_KEY);

                if (storedToken && storedUser) {
                    setUser(JSON.parse(storedUser) as User);
                }
            } catch (err) {
                console.error("Error initializing auth:", err);
                localStorage.removeItem(TOKEN_KEY);
                localStorage.removeItem(USER_KEY);
            } finally {
                setLoading(false);
            }
        };

        initAuth();
    }, []);

    const login = async (
        email: string,
        password: string,
        rememberMe: boolean = false
    ): Promise<{ success: boolean }> => {
        setError(null);
        try {
            const { token, refreshToken, user: userData } = await authService.login({ email, password });

            localStorage.setItem(TOKEN_KEY, token);
            localStorage.setItem('refresh_token', refreshToken);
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
            localStorage.removeItem(TOKEN_KEY);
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
