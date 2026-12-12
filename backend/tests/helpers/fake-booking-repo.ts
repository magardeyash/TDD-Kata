import { Booking } from '../../src/domain/booking';
import {
  assertEventBookable,
  calculateBookingTotal,
  validateTicketCount,
} from '../../src/domain/booking-rules';
import { NotFoundError } from '../../src/domain/errors';
import {
  AtomicBookInput,
  BookingRepository,
  CreateBookingData,
} from '../../src/repositories/booking.repository';
import { FakeEventRepository } from './fake-event-repo';

export class FakeBookingRepository implements BookingRepository {
  private bookings: Booking[] = [];
  private nextId = 1;

  constructor(private readonly events?: FakeEventRepository) {}

  async create(data: CreateBookingData): Promise<Booking> {
    const booking: Booking = {
      id: `booking-${this.nextId++}`,
      userId: data.userId,
      eventId: data.eventId,
      tickets: data.tickets,
      totalPrice: data.totalPrice,
      bookedAt: data.bookedAt,
      status: 'confirmed',
      cancelledAt: null,
    };
    this.bookings.push(booking);
    return booking;
  }

  async bookAtomically(input: AtomicBookInput): Promise<Booking> {
    if (!this.events) {
      throw new Error('FakeEventRepository is required for bookAtomically');
    }
    const event = await this.events.findById(input.eventId);
    if (!event) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }
    assertEventBookable(event.startsAt, input.now);
    validateTicketCount(input.tickets, event.seatsAvailable);
    const totalPrice = calculateBookingTotal(event.ticketPrice, input.tickets);
    await this.events.addSeats(input.eventId, -input.tickets);
    return this.create({
      userId: input.userId,
      eventId: input.eventId,
      tickets: input.tickets,
      totalPrice,
      bookedAt: input.now,
    });
  }

  getAll(): Booking[] {
    return [...this.bookings];
  }
}
