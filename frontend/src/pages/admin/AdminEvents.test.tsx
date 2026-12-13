import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../test/msw';
import { ToastProvider } from '../../context/ToastContext';
import { AdminEvents } from './AdminEvents';

const API_URL = 'http://localhost:3000/api';

describe('AdminEvents', () => {
  it('asks for confirmation before deleting an event and refreshes list', async () => {
    const user = userEvent.setup();
    let deleted = false;

    server.use(
      http.get(`${API_URL}/events`, () =>
        HttpResponse.json(
          deleted
            ? []
            : [
                {
                  id: 'evt-1',
                  eventCode: 'CON-101',
                  name: 'Monsoon Indie Night',
                  venue: 'Pune',
                  category: 'concert',
                  startsAt: '2027-11-01T18:30:00.000Z',
                  ticketPrice: 999,
                  seatsAvailable: 40,
                },
              ]
        )
      ),
      http.delete(`${API_URL}/events/evt-1`, () => {
        deleted = true;
        return new HttpResponse(null, { status: 204 });
      })
    );

    render(
      <ToastProvider>
        <AdminEvents />
      </ToastProvider>
    );

    expect(await screen.findByText('Monsoon Indie Night')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /delete/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm delete/i }));

    await waitFor(() => {
      expect(screen.queryByText('Monsoon Indie Night')).not.toBeInTheDocument();
    });
  });

  it('displays 409 conflict message when deleting an event with confirmed bookings', async () => {
    const user = userEvent.setup();

    server.use(
      http.get(`${API_URL}/events`, () =>
        HttpResponse.json([
          {
            id: 'evt-1',
            eventCode: 'CON-101',
            name: 'Booked Show',
            venue: 'Pune',
            category: 'concert',
            startsAt: '2027-11-01T18:30:00.000Z',
            ticketPrice: 999,
            seatsAvailable: 40,
          },
        ])
      ),
      http.delete(`${API_URL}/events/evt-1`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'EVENT_HAS_CONFIRMED_BOOKINGS',
              message: 'Cannot delete an event with confirmed bookings',
              details: [],
            },
          },
          { status: 409 }
        )
      )
    );

    render(
      <ToastProvider>
        <AdminEvents />
      </ToastProvider>
    );

    await user.click(await screen.findByRole('button', { name: /delete/i }));
    await user.click(screen.getByRole('button', { name: /confirm delete/i }));

    expect(
      await screen.findByText(/cannot delete an event with confirmed bookings/i)
    ).toBeInTheDocument();
  });

  it('validates add-seats input and increments seatsAvailable', async () => {
    const user = userEvent.setup();
    let seats = 40;

    server.use(
      http.get(`${API_URL}/events`, () =>
        HttpResponse.json([
          {
            id: 'evt-1',
            eventCode: 'CON-101',
            name: 'Monsoon Indie Night',
            venue: 'Pune',
            category: 'concert',
            startsAt: '2027-11-01T18:30:00.000Z',
            ticketPrice: 999,
            seatsAvailable: seats,
          },
        ])
      ),
      http.post(`${API_URL}/events/evt-1/add-seats`, async ({ request }) => {
        const body = (await request.json()) as { seats: number };
        seats += body.seats;
        return HttpResponse.json({
          id: 'evt-1',
          eventCode: 'CON-101',
          name: 'Monsoon Indie Night',
          venue: 'Pune',
          category: 'concert',
          startsAt: '2027-11-01T18:30:00.000Z',
          ticketPrice: 999,
          seatsAvailable: seats,
        });
      })
    );

    render(
      <ToastProvider>
        <AdminEvents />
      </ToastProvider>
    );

    const seatsInput = await screen.findByLabelText(/seats to add for monsoon indie night/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, '0');
    await user.click(screen.getByRole('button', { name: /add seats/i }));

    expect(await screen.findByText(/enter a positive whole number/i)).toBeInTheDocument();

    await user.clear(seatsInput);
    await user.type(seatsInput, '25');
    await user.click(screen.getByRole('button', { name: /add seats/i }));

    await waitFor(() => {
      expect(screen.getByText(/65 seats/i)).toBeInTheDocument();
    });
  });
});
