import { Booking, BookingWithEvent } from '../domain/booking';

export interface CreateBookingData {
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
}

export interface AtomicBookInput {
  userId: string;
  eventId: string;
  tickets: number;
  now: Date;
}

/**
 * Persistence abstraction for bookings.
 */
export interface BookingRepository {
  create(data: CreateBookingData): Promise<Booking>;
  bookAtomically(input: AtomicBookInput): Promise<Booking>;
  findByUserId(userId: string): Promise<BookingWithEvent[]>;
}
