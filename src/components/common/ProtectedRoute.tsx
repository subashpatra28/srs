// src/components/common/ProtectedRoute.tsx

import React, { type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/useAuth";

interface ProtectedRouteProps {
    children: ReactNode;
    allowedRoles?: string[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => { // FIXED: Added allowedRoles
    const { isAuthenticated, loading, user } = useAuth(); // FIXED: Added user

    if (loading) {
        return (
            <div
                role="status"
                aria-live="polite"
                aria-label="Loading application"
                style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    height: "100vh",
                }}
            >
                <div className="loading-spinner" />
                <p>Loading...</p>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    // FIXED: Now allowedRoles and user are defined
    if (allowedRoles && user && !allowedRoles.some((role) => role.toLowerCase() === user.role.toLowerCase())) {
        return <Navigate to="/dashboard" replace />;
    }

    return <>{children}</>;
};

export default ProtectedRoute;
