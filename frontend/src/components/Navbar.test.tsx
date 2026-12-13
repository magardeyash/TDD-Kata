import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { Navbar } from './Navbar';

function renderNavbar(role?: 'USER' | 'ADMIN') {
  if (role) {
    localStorage.setItem('stagepass_token', 'tok');
    localStorage.setItem(
      'stagepass_user',
      JSON.stringify({
        id: 'u-1',
        name: role === 'ADMIN' ? 'Admin User' : 'Alice',
        email: 'user@example.com',
        role,
        createdAt: '2026-01-01T00:00:00.000Z',
      })
    );
  }
  return render(
    <AuthProvider>
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    </AuthProvider>
  );
}

describe('Navbar', () => {
  it('shows Sign in and Register links for anonymous visitors', () => {
    renderNavbar();
    expect(screen.getByRole('link', { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /register/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /manage events/i })).not.toBeInTheDocument();
  });

  it('hides admin links for standard USER and logs out on click', async () => {
    const user = userEvent.setup();
    renderNavbar('USER');

    expect(screen.getByRole('link', { name: /events/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /my bookings/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /manage events/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /logout/i }));
    expect(localStorage.getItem('stagepass_token')).toBeNull();
  });

  it('shows Manage Events link for ADMIN users', () => {
    renderNavbar('ADMIN');
    expect(screen.getByRole('link', { name: /manage events/i })).toBeInTheDocument();
  });
});
