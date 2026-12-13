import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { EventCard } from './EventCard';
import type { EventItem } from '../types/api';

const sampleEvent: EventItem = {
  id: 'evt-1',
  eventCode: 'CON-101',
  name: 'Monsoon Indie Night',
  venue: 'Pune Amphitheatre',
  category: 'concert',
  startsAt: '2027-11-01T18:30:00.000Z',
  ticketPrice: 999,
  seatsAvailable: 42,
};

describe('EventCard', () => {
  it('displays name, venue, category, formatted date, ₹ price, and seats left', () => {
    render(<EventCard event={sampleEvent} onBook={() => undefined} />);

    expect(screen.getByText('Monsoon Indie Night')).toBeInTheDocument();
    expect(screen.getByText('Pune Amphitheatre')).toBeInTheDocument();
    expect(screen.getByText(/concert/i)).toBeInTheDocument();
    expect(screen.getByText(/CON-101/)).toBeInTheDocument();
    expect(screen.getByText(/₹999/)).toBeInTheDocument();
    expect(screen.getByText(/42 seats left/i)).toBeInTheDocument();
    expect(screen.getByText(/2027/)).toBeInTheDocument();
  });

  it('disables Book button with Sold out label when seatsAvailable is 0', () => {
    render(
      <EventCard
        event={{ ...sampleEvent, seatsAvailable: 0 }}
        onBook={() => undefined}
      />
    );

    const button = screen.getByRole('button', { name: /sold out/i });
    expect(button).toBeDisabled();
    expect(screen.getByText(/no seats remaining/i)).toBeInTheDocument();
  });

  it('disables Book button with Event started label when startsAt is in the past', () => {
    render(
      <EventCard
        event={{ ...sampleEvent, startsAt: '2020-01-01T10:00:00.000Z' }}
        onBook={() => undefined}
      />
    );

    const button = screen.getByRole('button', { name: /event started/i });
    expect(button).toBeDisabled();
    expect(screen.getByText(/booking closed/i)).toBeInTheDocument();
  });
});
