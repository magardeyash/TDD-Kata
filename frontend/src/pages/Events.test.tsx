import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../test/msw';
import { ToastProvider } from '../context/ToastContext';
import { Events } from './Events';

const API_URL = 'http://localhost:3000/api';

describe('Events dashboard', () => {
  it('shows loading skeleton then renders upcoming events list', async () => {
    server.use(
      http.get(`${API_URL}/events`, () =>
        HttpResponse.json([
          {
            id: 'evt-1',
            eventCode: 'CON-101',
            name: 'Monsoon Indie Night',
            venue: 'Pune Amphitheatre',
            category: 'concert',
            startsAt: '2027-11-01T18:30:00.000Z',
            ticketPrice: 999,
            seatsAvailable: 42,
          },
        ])
      )
    );

    render(
      <ToastProvider>
        <Events />
      </ToastProvider>
    );

    expect(screen.getByLabelText(/loading events/i)).toBeInTheDocument();
    expect(await screen.findByText('Monsoon Indie Night')).toBeInTheDocument();
  });

  it('shows empty state when no events are returned', async () => {
    server.use(http.get(`${API_URL}/events`, () => HttpResponse.json([])));

    render(
      <ToastProvider>
        <Events />
      </ToastProvider>
    );

    expect(await screen.findByText(/no upcoming events/i)).toBeInTheDocument();
  });

  it('shows error state and retries fetching when Retry is clicked', async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      http.get(`${API_URL}/events`, () => {
        calls += 1;
        if (calls === 1) {
          return HttpResponse.json(
            { error: { code: 'SERVER_ERROR', message: 'Service unavailable', details: [] } },
            { status: 500 }
          );
        }
        return HttpResponse.json([
          {
            id: 'evt-2',
            eventCode: 'CONF-202',
            name: 'Systems Summit',
            venue: 'Bengaluru Hall',
            category: 'conference',
            startsAt: '2027-12-10T09:00:00.000Z',
            ticketPrice: 1500,
            seatsAvailable: 100,
          },
        ]);
      })
    );

    render(
      <ToastProvider>
        <Events />
      </ToastProvider>
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(/service unavailable/i);
    await user.click(screen.getByRole('button', { name: /retry/i }));

    await waitFor(() => {
      expect(screen.getByText('Systems Summit')).toBeInTheDocument();
    });
  });

  it('books an event, shows confirmation toast, and refreshes the list', async () => {
    const user = userEvent.setup();
    let seats = 10;

    server.use(
      http.get(`${API_URL}/events`, () =>
        HttpResponse.json([
          {
            id: 'evt-1',
            eventCode: 'CON-101',
            name: 'Monsoon Indie Night',
            venue: 'Pune Amphitheatre',
            category: 'concert',
            startsAt: '2027-11-01T18:30:00.000Z',
            ticketPrice: 500,
            seatsAvailable: seats,
          },
        ])
      ),
      http.post(`${API_URL}/events/evt-1/book`, () => {
        seats = 8;
        return HttpResponse.json(
          {
            id: 'bk-1',
            userId: 'u-1',
            eventId: 'evt-1',
            tickets: 2,
            totalPrice: 1000,
            bookedAt: '2026-06-01T10:00:00.000Z',
            status: 'confirmed',
            cancelledAt: null,
          },
          { status: 201 }
        );
      })
    );

    render(
      <ToastProvider>
        <Events />
      </ToastProvider>
    );

    expect(await screen.findByText(/10 seats left/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^book$/i }));
    await user.click(screen.getByRole('button', { name: /increase tickets/i }));
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByText(/booking confirmed/i)).toBeInTheDocument();
    expect(await screen.findByText(/8 seats left/i)).toBeInTheDocument();
  });
});
