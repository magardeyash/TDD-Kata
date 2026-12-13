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

export interface AtomicCancelInput {
  bookingId: string;
  userId: string;
  now: Date;
}

/**
 * Persistence abstraction for bookings.
 */
export interface BookingRepository {
  create(data: CreateBookingData): Promise<Booking>;
  bookAtomically(input: AtomicBookInput): Promise<Booking>;
  cancelAtomically(input: AtomicCancelInput): Promise<Booking>;
  findById(id: string): Promise<Booking | null>;
  findByUserId(userId: string): Promise<BookingWithEvent[]>;
  markCancelled(id: string, cancelledAt: Date): Promise<Booking>;
}
