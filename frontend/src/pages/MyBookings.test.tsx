import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../test/msw';
import { ToastProvider } from '../context/ToastContext';
import { MyBookings } from './MyBookings';

const API_URL = 'http://localhost:3000/api';

describe('MyBookings page', () => {
  it('renders bookings with status badges and event details', async () => {
    server.use(
      http.get(`${API_URL}/bookings/me`, () =>
        HttpResponse.json([
          {
            id: 'bk-1',
            userId: 'u-1',
            eventId: 'evt-1',
            tickets: 2,
            totalPrice: 1000,
            bookedAt: '2026-05-01T10:00:00.000Z',
            status: 'confirmed',
            cancelledAt: null,
            event: {
              id: 'evt-1',
              eventCode: 'CON-101',
              name: 'Monsoon Indie Night',
              venue: 'Pune Amphitheatre',
              category: 'concert',
              startsAt: '2027-11-01T18:30:00.000Z',
              ticketPrice: 500,
            },
          },
          {
            id: 'bk-2',
            userId: 'u-1',
            eventId: 'evt-2',
            tickets: 1,
            totalPrice: 750,
            bookedAt: '2026-04-01T10:00:00.000Z',
            status: 'cancelled',
            cancelledAt: '2026-04-02T10:00:00.000Z',
            event: {
              id: 'evt-2',
              eventCode: 'TH-202',
              name: 'Classic Theatre Evening',
              venue: 'Prithvi Stage',
              category: 'theatre',
              startsAt: '2027-12-01T18:30:00.000Z',
              ticketPrice: 750,
            },
          },
        ])
      )
    );

    render(
      <ToastProvider>
        <MyBookings />
      </ToastProvider>
    );

    expect(await screen.findByText('Monsoon Indie Night')).toBeInTheDocument();
    expect(screen.getByText('Classic Theatre Evening')).toBeInTheDocument();
    expect(screen.getByText(/Pune Amphitheatre/)).toBeInTheDocument();
    expect(screen.getByText(/₹1,000/)).toBeInTheDocument();
    expect(screen.getByText(/confirmed/i)).toBeInTheDocument();
    expect(screen.getByText(/cancelled/i)).toBeInTheDocument();
  });

  it('shows empty state when user has no bookings', async () => {
    server.use(http.get(`${API_URL}/bookings/me`, () => HttpResponse.json([])));

    render(
      <ToastProvider>
        <MyBookings />
      </ToastProvider>
    );

    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
  });

  it('shows Cancel button only for confirmed bookings of events that have not started', async () => {
    server.use(
      http.get(`${API_URL}/bookings/me`, () =>
        HttpResponse.json([
          {
            id: 'bk-upcoming',
            userId: 'u-1',
            eventId: 'evt-1',
            tickets: 1,
            totalPrice: 500,
            bookedAt: '2026-05-01T10:00:00.000Z',
            status: 'confirmed',
            cancelledAt: null,
            event: {
              id: 'evt-1',
              eventCode: 'CON-101',
              name: 'Upcoming Show',
              venue: 'Pune',
              category: 'concert',
              startsAt: '2027-11-01T18:30:00.000Z',
              ticketPrice: 500,
            },
          },
          {
            id: 'bk-past',
            userId: 'u-1',
            eventId: 'evt-2',
            tickets: 1,
            totalPrice: 500,
            bookedAt: '2020-01-01T10:00:00.000Z',
            status: 'confirmed',
            cancelledAt: null,
            event: {
              id: 'evt-2',
              eventCode: 'CON-102',
              name: 'Past Show',
              venue: 'Mumbai',
              category: 'concert',
              startsAt: '2020-02-01T18:30:00.000Z',
              ticketPrice: 500,
            },
          },
          {
            id: 'bk-cancelled',
            userId: 'u-1',
            eventId: 'evt-3',
            tickets: 1,
            totalPrice: 500,
            bookedAt: '2026-05-01T10:00:00.000Z',
            status: 'cancelled',
            cancelledAt: '2026-05-02T10:00:00.000Z',
            event: {
              id: 'evt-3',
              eventCode: 'CON-103',
              name: 'Cancelled Show',
              venue: 'Delhi',
              category: 'concert',
              startsAt: '2027-12-01T18:30:00.000Z',
              ticketPrice: 500,
            },
          },
        ])
      )
    );

    render(
      <ToastProvider>
        <MyBookings />
      </ToastProvider>
    );

    expect(await screen.findByText('Upcoming Show')).toBeInTheDocument();
    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);
  });

  it('opens confirmation dialog, cancels booking, and refreshes list', async () => {
    const user = userEvent.setup();
    let status: 'confirmed' | 'cancelled' = 'confirmed';

    server.use(
      http.get(`${API_URL}/bookings/me`, () =>
        HttpResponse.json([
          {
            id: 'bk-1',
            userId: 'u-1',
            eventId: 'evt-1',
            tickets: 2,
            totalPrice: 1000,
            bookedAt: '2026-05-01T10:00:00.000Z',
            status,
            cancelledAt: status === 'cancelled' ? '2026-05-02T10:00:00.000Z' : null,
            event: {
              id: 'evt-1',
              eventCode: 'CON-101',
              name: 'Upcoming Show',
              venue: 'Pune',
              category: 'concert',
              startsAt: '2027-11-01T18:30:00.000Z',
              ticketPrice: 500,
            },
          },
        ])
      ),
      http.post(`${API_URL}/bookings/bk-1/cancel`, () => {
        status = 'cancelled';
        return HttpResponse.json({
          id: 'bk-1',
          userId: 'u-1',
          eventId: 'evt-1',
          tickets: 2,
          totalPrice: 1000,
          bookedAt: '2026-05-01T10:00:00.000Z',
          status: 'cancelled',
          cancelledAt: '2026-05-02T10:00:00.000Z',
        });
      })
    );

    render(
      <ToastProvider>
        <MyBookings />
      </ToastProvider>
    );

    await user.click(await screen.findByRole('button', { name: /cancel booking/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm cancel/i }));

    await waitFor(() => {
      expect(screen.getByText(/^cancelled$/i)).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  });
});
