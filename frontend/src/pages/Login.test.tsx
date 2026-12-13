import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { server } from '../test/msw';
import { AuthProvider } from '../context/AuthContext';
import { Login } from './Login';

const API_URL = 'http://localhost:3000/api';

function renderLogin() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/events" element={<div>Events Dashboard</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

describe('Login page', () => {
  it('stores token and redirects to /events on valid credentials', async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${API_URL}/auth/login`, () =>
        HttpResponse.json({
          token: 'signed-jwt-token',
          user: {
            id: 'u-1',
            name: 'Alice',
            email: 'alice@example.com',
            role: 'USER',
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        })
      )
    );

    renderLogin();

    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Events Dashboard')).toBeInTheDocument();
    });
    expect(localStorage.getItem('stagepass_token')).toBe('signed-jwt-token');
  });

  it('shows invalid credentials error when login returns 401', async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${API_URL}/auth/login`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'INVALID_CREDENTIALS',
              message: 'Invalid email or password',
              details: [],
            },
          },
          { status: 401 }
        )
      )
    );

    renderLogin();

    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/password/i), 'wrongpass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid email or password/i);
    expect(localStorage.getItem('stagepass_token')).toBeNull();
  });
});
