import { Booking } from '../domain/booking';
import {
  assertEventBookable,
  calculateBookingTotal,
  validateTicketCount,
} from '../domain/booking-rules';
import { NotFoundError } from '../domain/errors';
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

  async book(input: BookEventInput): Promise<Booking> {
    const now = this.clock.now();
    const event = await this.events.findById(input.eventId);
    if (!event) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }
    assertEventBookable(event.startsAt, now);
    validateTicketCount(input.tickets, event.seatsAvailable);
    const totalPrice = calculateBookingTotal(event.ticketPrice, input.tickets);
    await this.events.addSeats(input.eventId, -input.tickets);
    return this.bookings.create({
      userId: input.userId,
      eventId: input.eventId,
      tickets: input.tickets,
      totalPrice,
      bookedAt: now,
    });
  }
}
