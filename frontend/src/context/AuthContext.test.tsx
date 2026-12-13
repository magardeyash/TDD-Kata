import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider, useAuth } from './AuthContext';
import type { User } from '../types/api';

const sampleUser: User = {
  id: 'u-1',
  name: 'Alice',
  email: 'alice@example.com',
  role: 'USER',
  createdAt: '2026-01-01T00:00:00.000Z',
};

function Probe() {
  const { user, token, isAuthenticated, login, logout } = useAuth();
  return (
    <div>
      <span data-testid="auth-status">{isAuthenticated ? 'yes' : 'no'}</span>
      <span data-testid="user-name">{user?.name ?? 'none'}</span>
      <span data-testid="token-val">{token ?? 'none'}</span>
      <button onClick={() => login('tok-123', sampleUser)}>Login</button>
      <button onClick={logout}>Logout</button>
    </div>
  );
}

describe('AuthContext', () => {
  it('starts unauthenticated when storage is empty and updates on login/logout', async () => {
    const user = userEvent.setup();
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>
    );

    expect(screen.getByTestId('auth-status')).toHaveTextContent('no');
    expect(screen.getByTestId('user-name')).toHaveTextContent('none');

    await user.click(screen.getByRole('button', { name: 'Login' }));
    expect(screen.getByTestId('auth-status')).toHaveTextContent('yes');
    expect(screen.getByTestId('user-name')).toHaveTextContent('Alice');
    expect(screen.getByTestId('token-val')).toHaveTextContent('tok-123');

    await user.click(screen.getByRole('button', { name: 'Logout' }));
    expect(screen.getByTestId('auth-status')).toHaveTextContent('no');
    expect(screen.getByTestId('user-name')).toHaveTextContent('none');
    expect(localStorage.getItem('stagepass_token')).toBeNull();
  });

  it('restores session from localStorage on mount', () => {
    localStorage.setItem('stagepass_token', 'saved-jwt');
    localStorage.setItem('stagepass_user', JSON.stringify(sampleUser));

    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>
    );

    expect(screen.getByTestId('auth-status')).toHaveTextContent('yes');
    expect(screen.getByTestId('user-name')).toHaveTextContent('Alice');
    expect(screen.getByTestId('token-val')).toHaveTextContent('saved-jwt');
  });

  it('throws when useAuth is used outside AuthProvider', () => {
    expect(() => render(<Probe />)).toThrow(/AuthProvider/);
  });
});
