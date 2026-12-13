import { Booking, BookingWithEvent } from '../domain/booking';
import { BookingRepository } from '../repositories/booking.repository';
import { EventRepository } from '../repositories/event.repository';
import { Clock, SystemClock } from '../utils/clock';

export interface BookEventInput {
  userId: string;
  eventId: string;
  tickets: number;
}

/**
 * Application service handling ticket booking operations.
 */
export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly _events: EventRepository,
    private readonly clock: Clock = new SystemClock(),
  ) {}

  /**
   * Books tickets for an event atomically, validating bookability and seat availability (R2, R3, R4, R7).
   */
  async book(input: BookEventInput): Promise<Booking> {
    return this.bookings.bookAtomically({
      userId: input.userId,
      eventId: input.eventId,
      tickets: input.tickets,
      now: this.clock.now(),
    });
  }

  /**
   * Returns all bookings for a user, newest first, with event summaries.
   */
  async listForUser(userId: string): Promise<BookingWithEvent[]> {
    return this.bookings.findByUserId(userId);
  }

  /**
   * Cancels a confirmed booking atomically, restoring seats once (R5).
   */
  async cancel(bookingId: string, userId: string): Promise<Booking> {
    return this.bookings.cancelAtomically({
      bookingId,
      userId,
      now: this.clock.now(),
    });
  }
}
