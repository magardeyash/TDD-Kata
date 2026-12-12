import { Booking } from '../../src/domain/booking';
import {
  BookingRepository,
  CreateBookingData,
} from '../../src/repositories/booking.repository';

export class FakeBookingRepository implements BookingRepository {
  private bookings: Booking[] = [];
  private nextId = 1;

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

  getAll(): Booking[] {
    return [...this.bookings];
  }
}
