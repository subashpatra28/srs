// src/components/Error/ServerErrorPage.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './ErrorPages.css';

export const ServerErrorPage: React.FC = () => {
    const navigate = useNavigate();
    const [retrying, setRetrying] = useState(false);

    const handleRetry = () => {
        setRetrying(true);
        setTimeout(() => {
            setRetrying(false);
            window.location.reload();
        }, 1000);
    };

    return (
        <div className="error-page-container">
            <div className="error-content">
                <div className="error-code">500</div>
                <div className="error-icon">⚠️</div>
                <h1>Server Error</h1>
                <p className="error-message">
                    Something went wrong on our end. We're working to fix it. Please try again later.
                </p>
                <div className="error-details">
                    <p>If the problem persists, please contact support.</p>
                </div>
                <div className="error-actions">
                    <button className="btn-primary" onClick={handleRetry} disabled={retrying}>
                        {retrying ? 'Retrying...' : '🔄 Retry'}
                    </button>
                    <button className="btn-secondary" onClick={() => navigate('/dashboard')}>
                        Back to Dashboard
                    </button>
                    <a href="mailto:support@company.com" className="btn-link">
                        Contact Support
                    </a>
                </div>
            </div>
        </div>
    );
};