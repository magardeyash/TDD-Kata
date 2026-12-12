import { Booking, BookingWithEvent } from '../domain/booking';
import { ConflictError, ForbiddenError } from '../domain/errors';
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
    private readonly events: EventRepository,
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

  async cancel(bookingId: string, userId: string): Promise<Booking> {
    const booking = await this.bookings.findById(bookingId);
    if (booking && booking.userId !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings');
    }
    if (booking && booking.status === 'cancelled') {
      throw new ConflictError('Booking is already cancelled', 'BOOKING_ALREADY_CANCELLED');
    }
    const cancelled = await this.bookings.markCancelled(bookingId, this.clock.now());
    if (booking) {
      await this.events.addSeats(booking.eventId, booking.tickets);
    }
    return cancelled;
  }
}
