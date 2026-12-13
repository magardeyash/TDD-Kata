import type { BookingStatus } from '../types/api';

export function computeTotalPrice(ticketPrice: number, tickets: number): number {
  return Math.round(ticketPrice * tickets * 100) / 100;
}

export function formatCurrency(amount: number): string {
  const hasFraction = Math.round(amount * 100) % 100 !== 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatEventDate(isoString: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(isoString));
}

export function isSoldOut(seatsAvailable: number): boolean {
  return seatsAvailable <= 0;
}

export function hasEventStarted(startsAt: string, now: Date = new Date()): boolean {
  return new Date(startsAt).getTime() <= now.getTime();
}

export function canCancelBooking(
  status: BookingStatus,
  startsAt?: string,
  now: Date = new Date()
): boolean {
  if (status !== 'confirmed' || !startsAt) {
    return false;
  }
  return !hasEventStarted(startsAt, now);
}
