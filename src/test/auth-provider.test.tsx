import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthProvider';
import { AuthContext } from '../context/AuthContext';
import { authService } from '../services/authService';
import { tokenStore } from '../services/tokenStore';

vi.mock('../services/authService', () => ({
  authService: {
    login: vi.fn(),
    refresh: vi.fn().mockRejectedValue(new Error('No session')),
    logout: vi.fn().mockResolvedValue(undefined),
  },
}));

function AuthProbe() {
  return (
    <AuthContext.Consumer>
      {(value) => (
        <>
          <span>{value?.isAuthenticated ? 'signed-in' : 'signed-out'}</span>
          <button onClick={() => value?.login('user@example.com', 'Password!123')}>Login</button>
        </>
      )}
    </AuthContext.Consumer>
  );
}

describe('AuthProvider', () => {
  it('keeps the access token in memory and stores only the user profile', async () => {
    vi.mocked(authService.login).mockResolvedValue({
      token: 'test-token',
      refreshToken: 'test-refresh-token',
      user: { id: '1', employeeId: 'EMP1', email: 'user@example.com', name: 'Test User', role: 'Employee' },
    });

    render(<AuthProvider><AuthProbe /></AuthProvider>);
    await userEvent.click(await screen.findByRole('button', { name: 'Login' }));

    await waitFor(() => expect(screen.getByText('signed-in')).toBeInTheDocument());
    expect(tokenStore.get()).toBe('test-token');
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('refresh_token')).toBeNull();
    expect(localStorage.getItem('user')).toContain('user@example.com');
  });
});
