import { Booking } from '../domain/booking';

export interface CreateBookingData {
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
}

/**
 * Persistence abstraction for bookings.
 */
export interface BookingRepository {
  create(data: CreateBookingData): Promise<Booking>;
}
