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

  async book(_input: BookEventInput): Promise<Booking> {
    throw new Error('Not implemented');
  }
}
