import { apiRequest } from './client';
import type { Booking } from '../types/api';

export function bookEvent(eventId: string, tickets: number): Promise<Booking> {
  return apiRequest<Booking>(`/events/${eventId}/book`, {
    method: 'POST',
    body: JSON.stringify({ tickets }),
  });
}

export function fetchMyBookings(): Promise<Booking[]> {
  return apiRequest<Booking[]>('/bookings/me');
}

export function cancelBooking(bookingId: string): Promise<Booking> {
  return apiRequest<Booking>(`/bookings/${bookingId}/cancel`, {
    method: 'POST',
  });
}
