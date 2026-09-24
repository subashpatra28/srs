// src/components/auth/AuthLayout.tsx

import React, { ReactNode } from "react";
import { FiCheckCircle, FiShield, FiZap } from "react-icons/fi";
import "./AuthLayout.css";

interface AuthLayoutProps {
    children: ReactNode;
    showBrandPanel?: boolean;
}

const AuthLayout: React.FC<AuthLayoutProps> = ({
    children,
    showBrandPanel = true,
}) => {
    return (
        <div className="auth-shell">
            {showBrandPanel && (
                <div className="brand-panel">
                    <div className="brand-panel-content">
                        <div className="brand-logo">
                            <div className="brand-logo-mark">SR</div>
                            <span className="brand-logo-text">SRS Portal</span>
                        </div>

                        <h1 className="brand-headline">
                            Manage requirements.
                            <br />
                            Ship with confidence.
                        </h1>
                        <p className="brand-subtext">
                            The all-in-one workspace for tracking, reviewing, and
                            delivering software requirements — built for modern teams.
                        </p>

                        <ul className="brand-features">
                            <li>
                                <FiCheckCircle /> Real-time collaboration
                            </li>
                            <li>
                                <FiShield /> Enterprise-grade security
                            </li>
                            <li>
                                <FiZap /> Lightning-fast workflows
                            </li>
                        </ul>

                        <div className="brand-footer">
                            <span>© {new Date().getFullYear()} SRS Portal Inc.</span>
                        </div>
                    </div>

                    {/* Decorative blobs */}
                    <div className="blob blob-1" />
                    <div className="blob blob-2" />
                    <div className="blob blob-3" />
                </div>
            )}

            <div className="form-panel">
                <div className="form-panel-inner">{children}</div>
            </div>
        </div>
    );
};

export default AuthLayout;