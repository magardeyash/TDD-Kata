import { Booking as PrismaBooking, PrismaClient } from '@prisma/client';
import { Booking, BookingStatus } from '../domain/booking';
import { BookingRepository, CreateBookingData } from './booking.repository';

function toDomainBooking(record: PrismaBooking): Booking {
  return {
    id: record.id,
    userId: record.userId,
    eventId: record.eventId,
    tickets: record.tickets,
    totalPrice: record.totalPrice.toNumber(),
    bookedAt: record.bookedAt,
    status: record.status as BookingStatus,
    cancelledAt: record.cancelledAt,
  };
}

/**
 * Prisma-backed BookingRepository implementation.
 */
export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(data: CreateBookingData): Promise<Booking> {
    const record = await this.prisma.booking.create({
      data: {
        userId: data.userId,
        eventId: data.eventId,
        tickets: data.tickets,
        totalPrice: data.totalPrice,
        bookedAt: data.bookedAt,
      },
    });
    return toDomainBooking(record);
  }
}
