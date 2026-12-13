import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BookDialog } from './BookDialog';
import type { EventItem } from '../types/api';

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
});
