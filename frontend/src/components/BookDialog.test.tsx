import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../test/msw';
import { BookDialog } from './BookDialog';
import type { EventItem } from '../types/api';

const API_URL = 'http://localhost:3000/api';

const sampleEvent: EventItem = {
  id: 'evt-1',
  eventCode: 'CON-101',
  name: 'Monsoon Indie Night',
  venue: 'Pune Amphitheatre',
  category: 'concert',
  startsAt: '2027-11-01T18:30:00.000Z',
  ticketPrice: 500,
  seatsAvailable: 3,
};

describe('BookDialog', () => {
  it('limits ticket quantity stepper between 1 and seatsAvailable and updates live ₹ total', async () => {
    const user = userEvent.setup();
    render(
      <BookDialog
        event={sampleEvent}
        onClose={vi.fn()}
        onSuccess={vi.fn()}
      />
    );

    const decreaseBtn = screen.getByRole('button', { name: /decrease tickets/i });
    const increaseBtn = screen.getByRole('button', { name: /increase tickets/i });

    expect(screen.getByTestId('ticket-count')).toHaveTextContent('1');
    expect(screen.getByTestId('live-total')).toHaveTextContent('₹500');
    expect(decreaseBtn).toBeDisabled();

    await user.click(increaseBtn);
    expect(screen.getByTestId('ticket-count')).toHaveTextContent('2');
    expect(screen.getByTestId('live-total')).toHaveTextContent('₹1,000');

    await user.click(increaseBtn);
    expect(screen.getByTestId('ticket-count')).toHaveTextContent('3');
    expect(screen.getByTestId('live-total')).toHaveTextContent('₹1,500');
    expect(increaseBtn).toBeDisabled();
  });

  it('submits booking and calls onSuccess on 201 Created', async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    let capturedBody: unknown = null;

    server.use(
      http.post(`${API_URL}/events/evt-1/book`, async ({ request }) => {
        capturedBody = await request.json();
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

    render(<BookDialog event={sampleEvent} onClose={vi.fn()} onSuccess={onSuccess} />);

    await user.click(screen.getByRole('button', { name: /increase tickets/i }));
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });
    expect(capturedBody).toEqual({ tickets: 2 });
  });

  it('shows server error message when booking fails with 409', async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${API_URL}/events/evt-1/book`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'INSUFFICIENT_SEATS',
              message: 'Only 1 seat left',
              details: [],
            },
          },
          { status: 409 }
        )
      )
    );

    render(<BookDialog event={sampleEvent} onClose={vi.fn()} onSuccess={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/only 1 seat left/i);
  });
});
