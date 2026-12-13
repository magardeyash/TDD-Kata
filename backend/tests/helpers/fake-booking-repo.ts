import { Booking, BookingWithEvent } from '../../src/domain/booking';
import {
  assertBookingCancellable,
  assertEventBookable,
  calculateBookingTotal,
  validateTicketCount,
} from '../../src/domain/booking-rules';
import { NotFoundError } from '../../src/domain/errors';
import {
  AtomicBookInput,
  AtomicCancelInput,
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

  async findById(id: string): Promise<Booking | null> {
    return this.bookings.find((b) => b.id === id) ?? null;
  }

  async markCancelled(id: string, cancelledAt: Date): Promise<Booking> {
    const index = this.bookings.findIndex((b) => b.id === id);
    if (index === -1) {
      throw new Error(`Booking ${id} not found`);
    }
    const updated: Booking = {
      ...this.bookings[index],
      status: 'cancelled',
      cancelledAt,
    };
    this.bookings[index] = updated;
    return updated;
  }

  async cancelAtomically(input: AtomicCancelInput): Promise<Booking> {
    if (!this.events) {
      throw new Error('FakeEventRepository is required for cancelAtomically');
    }
    const booking = await this.findById(input.bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found', 'BOOKING_NOT_FOUND');
    }
    const event = await this.events.findById(booking.eventId);
    if (!event) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }
    assertBookingCancellable(booking, input.userId, event.startsAt, input.now);
    const cancelled = await this.markCancelled(input.bookingId, input.now);
    await this.events.addSeats(booking.eventId, booking.tickets);
    return cancelled;
  }

  async findByUserId(userId: string): Promise<BookingWithEvent[]> {
    const userBookings = this.bookings
      .filter((b) => b.userId === userId)
      .sort((a, b) => b.bookedAt.getTime() - a.bookedAt.getTime());

    const results: BookingWithEvent[] = [];
    for (const booking of userBookings) {
      const event = this.events ? await this.events.findById(booking.eventId) : null;
      if (!event) {
        throw new Error(`Event ${booking.eventId} not found`);
      }
      results.push({
        ...booking,
        event: {
          id: event.id,
          eventCode: event.eventCode,
          name: event.name,
          venue: event.venue,
          category: event.category,
          startsAt: event.startsAt,
          ticketPrice: event.ticketPrice,
        },
      });
    }
    return results;
  }

  getAll(): Booking[] {
    return [...this.bookings];
  }
}
