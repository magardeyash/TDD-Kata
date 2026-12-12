import { Booking } from '../domain/booking';
import { assertEventBookable, validateTicketCount } from '../domain/booking-rules';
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
    if (event) {
      assertEventBookable(event.startsAt, now);
      validateTicketCount(input.tickets, event.seatsAvailable);
    }
    const ticketPrice = event?.ticketPrice ?? 0;
    const totalPrice = Number((ticketPrice * input.tickets).toFixed(2));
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
