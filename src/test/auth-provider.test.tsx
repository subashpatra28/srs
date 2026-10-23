import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthProvider';
import { AuthContext } from '../context/AuthContext';
import { authService } from '../services/authService';

vi.mock('../services/authService', () => ({
  authService: {
    login: vi.fn(),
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
  it('stores the token under the shared service key after login', async () => {
    vi.mocked(authService.login).mockResolvedValue({
      token: 'test-token',
      refreshToken: 'test-refresh-token',
      user: { id: '1', employeeId: 'EMP1', email: 'user@example.com', name: 'Test User', role: 'Employee' },
    });

    render(<AuthProvider><AuthProbe /></AuthProvider>);
    await userEvent.click(await screen.findByRole('button', { name: 'Login' }));

    await waitFor(() => expect(screen.getByText('signed-in')).toBeInTheDocument());
    expect(localStorage.getItem('token')).toBe('test-token');
    expect(localStorage.getItem('refresh_token')).toBe('test-refresh-token');
    expect(localStorage.getItem('user')).toContain('user@example.com');
  });
});
