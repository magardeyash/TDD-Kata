import { Booking } from '../domain/booking';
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
    await this.events.addSeats(input.eventId, -input.tickets);
    return this.bookings.create({
      userId: input.userId,
      eventId: input.eventId,
      tickets: input.tickets,
      totalPrice: 0,
      bookedAt: this.clock.now(),
    });
  }
}
