import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import ProtectedRoute from '../components/common/ProtectedRoute';

const authState = vi.hoisted(() => ({
  value: { isAuthenticated: false, loading: false, user: null as { id: string; employeeId: string; email: string; name: string; role: 'Admin' | 'Manager' | 'Employee' } | null },
}));

vi.mock('../context/useAuth', () => ({
  useAuth: () => authState.value,
}));

describe('ProtectedRoute', () => {
  it('redirects unauthenticated users to login', () => {
    render(<MemoryRouter initialEntries={['/private']}><ProtectedRoute><span>Private</span></ProtectedRoute></MemoryRouter>);

    expect(screen.queryByText('Private')).not.toBeInTheDocument();
  });

  it('hides routes when the authenticated role is not allowed', () => {
    authState.value = {
      isAuthenticated: true,
      loading: false,
      user: { id: '1', employeeId: 'EMP1', email: 'employee@example.com', name: 'Employee', role: 'Employee' },
    };
    render(<MemoryRouter initialEntries={['/admin']}><ProtectedRoute allowedRoles={['admin']}><span>Admin only</span></ProtectedRoute></MemoryRouter>);

    expect(screen.queryByText('Admin only')).not.toBeInTheDocument();
  });

  it('allows backend-style capitalized roles for lowercase route declarations', () => {
    authState.value = {
      isAuthenticated: true,
      loading: false,
      user: { id: '1', employeeId: 'EMP1', email: 'admin@example.com', name: 'Admin', role: 'Admin' },
    };
    render(<MemoryRouter initialEntries={['/admin']}><ProtectedRoute allowedRoles={['admin']}><span>Admin only</span></ProtectedRoute></MemoryRouter>);

    expect(screen.getByText('Admin only')).toBeInTheDocument();
  });

  it.each([
    ['Employee', ['admin'], false],
    ['Manager', ['admin', 'manager'], true],
    ['Admin', ['admin'], true],
  ] as const)('applies the role guard for %s', (role, allowedRoles, allowed) => {
    authState.value = {
      isAuthenticated: true,
      loading: false,
      user: { id: '1', employeeId: 'EMP1', email: 'person@example.com', name: role, role },
    };
    render(<MemoryRouter initialEntries={['/protected']}><ProtectedRoute allowedRoles={[...allowedRoles]}><span>Protected page</span></ProtectedRoute></MemoryRouter>);
    expect(Boolean(screen.queryByText('Protected page'))).toBe(allowed);
  });
});
