import { Booking as PrismaBooking, Prisma, PrismaClient } from '@prisma/client';
import { Booking, BookingStatus } from '../domain/booking';
import {
  assertEventBookable,
  calculateBookingTotal,
  validateTicketCount,
} from '../domain/booking-rules';
import { ConflictError, NotFoundError } from '../domain/errors';
import { AtomicBookInput, BookingRepository, CreateBookingData } from './booking.repository';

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

function isTransientLockError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (
      error.code === 'P1008' ||
      error.code === 'P2028' ||
      error.code === 'P2034' ||
      error.code === 'P2010'
    ) {
      return true;
    }
  }
  if (!(error instanceof Error)) {
    return false;
  }
  const message = error.message.toLowerCase();
  return (
    message.includes('database is locked') ||
    message.includes('sqlite_busy') ||
    message.includes('busy') ||
    message.includes('timed out') ||
    message.includes('transaction')
  );
}

async function runWithLockRetry<T>(fn: () => Promise<T>, maxAttempts = 30): Promise<T> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (!isTransientLockError(error) || attempt === maxAttempts) {
        throw error;
      }
      const delayMs = 20 + attempt * 5 + Math.floor(Math.random() * 30);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw new Error('Unreachable');
}

/**
 * Prisma-backed BookingRepository implementation.
 */
export class PrismaBookingRepository implements BookingRepository {
  private writeQueue: Promise<unknown> = Promise.resolve();

  constructor(private readonly prisma: PrismaClient) {}

  private enqueueWrite<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.writeQueue.then(fn, fn);
    this.writeQueue = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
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

    return this.enqueueWrite(() =>
      runWithLockRetry(() =>
        this.prisma.$transaction(
          async (tx) => {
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
          },
          { maxWait: 15000, timeout: 15000 },
        ),
      ),
    );
  }
}
