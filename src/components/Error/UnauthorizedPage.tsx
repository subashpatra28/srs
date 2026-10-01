// src/components/Error/UnauthorizedPage.tsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import './ErrorPages.css';

export const UnauthorizedPage: React.FC = () => {
    const navigate = useNavigate();

    return (
        <div className="error-page-container">
            <div className="error-content">
                <div className="error-code">403</div>
                <div className="error-icon">🔒</div>
                <h1>Access Denied</h1>
                <p className="error-message">
                    Sorry, you don't have permission to access this page. Please contact your administrator if you believe this is an error.
                </p>
                <div className="error-actions">
                    <button className="btn-primary" onClick={() => navigate('/dashboard')}>
                        ← Back to Dashboard
                    </button>
                    <button className="btn-secondary" onClick={() => navigate(-1)}>
                        Go Back
                    </button>
                </div>
            </div>
        </div>
    );
};