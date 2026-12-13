import { describe, expect, it } from 'vitest';
import {
  canCancelBooking,
  computeTotalPrice,
  formatCurrency,
  hasEventStarted,
  isSoldOut,
} from './booking';

describe('booking utils', () => {
  it('computes total price accurately', () => {
    expect(computeTotalPrice(500, 3)).toBe(1500);
    expect(computeTotalPrice(499.5, 2)).toBe(999);
    expect(computeTotalPrice(500, 0)).toBe(0);
  });

  it('formats INR currency with ₹ symbol', () => {
    expect(formatCurrency(1200)).toBe('₹1,200');
    expect(formatCurrency(499.5)).toBe('₹499.50');
  });

  it('detects sold out events when seatsAvailable <= 0', () => {
    expect(isSoldOut(0)).toBe(true);
    expect(isSoldOut(-1)).toBe(true);
    expect(isSoldOut(1)).toBe(false);
  });

  it('detects whether event has started relative to now', () => {
    const now = new Date('2026-06-01T12:00:00.000Z');
    expect(hasEventStarted('2026-06-01T11:59:59.000Z', now)).toBe(true);
    expect(hasEventStarted('2026-06-01T12:00:00.000Z', now)).toBe(true);
    expect(hasEventStarted('2026-06-01T12:00:01.000Z', now)).toBe(false);
  });

  it('allows cancellation only for confirmed bookings of future events', () => {
    const now = new Date('2026-06-01T12:00:00.000Z');
    expect(canCancelBooking('confirmed', '2026-06-02T12:00:00.000Z', now)).toBe(true);
    expect(canCancelBooking('cancelled', '2026-06-02T12:00:00.000Z', now)).toBe(false);
    expect(canCancelBooking('confirmed', '2026-06-01T12:00:00.000Z', now)).toBe(false);
    expect(canCancelBooking('confirmed', '2026-05-30T12:00:00.000Z', now)).toBe(false);
  });
});
