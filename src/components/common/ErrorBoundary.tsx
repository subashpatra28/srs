import React, { type ErrorInfo, type ReactNode } from 'react';

interface Props { children: ReactNode }
interface State { hasError: boolean }

export class ErrorBoundary extends React.Component<Props, State> {
    state: State = { hasError: false };

    static getDerivedStateFromError(): State {
        return { hasError: true };
    }

    componentDidCatch(error: Error, info: ErrorInfo): void {
        console.error('Unhandled application error', error, info.componentStack);
    }

    handleReload = (): void => {
        window.location.reload();
    };

    render(): ReactNode {
        if (!this.state.hasError) return this.props.children;
        return (
            <main className="app-error-screen" role="alert">
                <h1>Something went wrong</h1>
                <p>The application could not render this page. Reload to try again.</p>
                <button type="button" onClick={this.handleReload}>Reload application</button>
            </main>
        );
    }
}
