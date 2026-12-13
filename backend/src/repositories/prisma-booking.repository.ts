import { Booking as PrismaBooking, PrismaClient } from '@prisma/client';
import { Booking, BookingStatus, BookingWithEvent } from '../domain/booking';
import {
  assertBookingCancellable,
  assertEventBookable,
  calculateBookingTotal,
  validateTicketCount,
} from '../domain/booking-rules';
import { ConflictError, NotFoundError } from '../domain/errors';
import { EventCategory } from '../domain/event';
import {
  AtomicBookInput,
  AtomicCancelInput,
  BookingRepository,
  CreateBookingData,
} from './booking.repository';
import { PrismaTransactionRunner, TransactionRunner } from './transaction-runner';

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
  private readonly txRunner: TransactionRunner;

  constructor(
    private readonly prisma: PrismaClient,
    txRunner?: TransactionRunner,
  ) {
    this.txRunner = txRunner ?? new PrismaTransactionRunner(prisma);
  }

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

  async bookAtomically(input: AtomicBookInput): Promise<Booking> {
    const event = await this.prisma.event.findUnique({ where: { id: input.eventId } });
    if (!event) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    assertEventBookable(event.startsAt, input.now);
    validateTicketCount(input.tickets, event.seatsAvailable);

    const totalPrice = calculateBookingTotal(event.ticketPrice.toNumber(), input.tickets);

    return this.txRunner.run(async (tx) => {
      const affected = await tx.$executeRaw`
        UPDATE Event
        SET seatsAvailable = seatsAvailable - ${input.tickets},
            updatedAt = ${input.now}
        WHERE id = ${input.eventId}
          AND seatsAvailable >= ${input.tickets}
      `;

      if (affected === 0) {
        throw new ConflictError('Insufficient seats available', 'INSUFFICIENT_SEATS');
      }

      const record = await tx.booking.create({
        data: {
          userId: input.userId,
          eventId: input.eventId,
          tickets: input.tickets,
          totalPrice,
          bookedAt: input.now,
        },
      });
      return toDomainBooking(record);
    });
  }

  async findById(id: string): Promise<Booking | null> {
    const record = await this.prisma.booking.findUnique({ where: { id } });
    return record ? toDomainBooking(record) : null;
  }

  async markCancelled(id: string, cancelledAt: Date): Promise<Booking> {
    const record = await this.prisma.booking.update({
      where: { id },
      data: {
        status: 'cancelled',
        cancelledAt,
      },
    });
    return toDomainBooking(record);
  }

  async cancelAtomically(input: AtomicCancelInput): Promise<Booking> {
    const booking = await this.prisma.booking.findUnique({
      where: { id: input.bookingId },
      include: { event: true },
    });
    if (!booking) {
      throw new NotFoundError('Booking not found', 'BOOKING_NOT_FOUND');
    }
    assertBookingCancellable(
      { userId: booking.userId, status: booking.status as BookingStatus },
      input.userId,
      booking.event.startsAt,
      input.now,
    );

    return this.txRunner.run(async (tx) => {
      const affected = await tx.$executeRaw`
        UPDATE Booking
        SET status = 'cancelled',
            cancelledAt = ${input.now}
        WHERE id = ${input.bookingId}
          AND status = 'confirmed'
      `;

      if (affected === 0) {
        throw new ConflictError('Booking is already cancelled', 'BOOKING_ALREADY_CANCELLED');
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });

      const updated = await tx.booking.findUnique({ where: { id: input.bookingId } });
      return toDomainBooking(updated!);
    });
  }

  async findByUserId(userId: string): Promise<BookingWithEvent[]> {
    const records = await this.prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
    return records.map((record) => ({
      ...toDomainBooking(record),
      event: {
        id: record.event.id,
        eventCode: record.event.eventCode,
        name: record.event.name,
        venue: record.event.venue,
        category: record.event.category as EventCategory,
        startsAt: record.event.startsAt,
        ticketPrice: record.event.ticketPrice.toNumber(),
      },
    }));
  }
}
