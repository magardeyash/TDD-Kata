import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { AdminRoute, ProtectedRoute } from './guards';
import type { User } from '../types/api';

function renderWithAuth(initialPath: string, storedUser?: User) {
  if (storedUser) {
    localStorage.setItem('stagepass_token', 'tok');
    localStorage.setItem('stagepass_user', JSON.stringify(storedUser));
  }
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route path="/events" element={<div>Events Page</div>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/protected" element={<div>Protected Content</div>} />
          </Route>
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<div>Admin Content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

describe('Route guards', () => {
  it('redirects anonymous users to /login for ProtectedRoute', () => {
    renderWithAuth('/protected');
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('allows authenticated users to access ProtectedRoute', () => {
    renderWithAuth('/protected', {
      id: 'u-1',
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('redirects non-admin users away from AdminRoute to /events', () => {
    renderWithAuth('/admin', {
      id: 'u-1',
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    expect(screen.getByText('Events Page')).toBeInTheDocument();
  });

  it('allows ADMIN users to access AdminRoute', () => {
    renderWithAuth('/admin', {
      id: 'a-1',
      name: 'Admin',
      email: 'admin@example.com',
      role: 'ADMIN',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    expect(screen.getByText('Admin Content')).toBeInTheDocument();
  });
});
