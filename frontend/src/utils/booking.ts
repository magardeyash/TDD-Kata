import type { BookingStatus } from '../types/api';

export function computeTotalPrice(_ticketPrice: number, _tickets: number): number {
  return -1;
}

export function formatCurrency(_amount: number): string {
  return '';
}

export function isSoldOut(_seatsAvailable: number): boolean {
  return false;
}

export function hasEventStarted(_startsAt: string, _now: Date = new Date()): boolean {
  return false;
}

export function canCancelBooking(
  _status: BookingStatus,
  _startsAt?: string,
  _now: Date = new Date()
): boolean {
  return false;
}
