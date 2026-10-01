// src/components/Error/NotFoundPage.tsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import './ErrorPages.css';

export const NotFoundPage: React.FC = () => {
    const navigate = useNavigate();

    return (
        <div className="error-page-container">
            <div className="error-content">
                <div className="error-code">404</div>
                <div className="error-icon">🔍</div>
                <h1>Page Not Found</h1>
                <p className="error-message">
                    Oops! The page you're looking for doesn't exist or has been moved.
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