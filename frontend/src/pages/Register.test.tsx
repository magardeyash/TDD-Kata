import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { server } from '../test/msw';
import { AuthProvider } from '../context/AuthContext';
import { Register } from './Register';

const API_URL = 'http://localhost:3000/api';

function renderRegister() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<div>Login Destination</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

describe('Register page', () => {
  it('shows client validation messages when fields are invalid', async () => {
    const user = userEvent.setup();
    renderRegister();

    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByText(/name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/valid email/i)).toBeInTheDocument();
    expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument();
  });

  it('registers user and redirects to /login on success', async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${API_URL}/auth/register`, () =>
        HttpResponse.json(
          {
            id: 'u-1',
            name: 'Alice',
            email: 'alice@example.com',
            role: 'USER',
            createdAt: '2026-01-01T00:00:00.000Z',
          },
          { status: 201 }
        )
      )
    );

    renderRegister();

    await user.type(screen.getByLabelText(/full name/i), 'Alice');
    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(screen.getByText('Login Destination')).toBeInTheDocument();
    });
  });

  it('displays server error message when email already exists', async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${API_URL}/auth/register`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'EMAIL_ALREADY_EXISTS',
              message: 'Email is already registered',
              details: [],
            },
          },
          { status: 409 }
        )
      )
    );

    renderRegister();

    await user.type(screen.getByLabelText(/full name/i), 'Alice');
    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/email is already registered/i);
  });
});
