import { Event as PrismaEvent, Prisma, PrismaClient } from '@prisma/client';
import { ConflictError } from '../domain/errors';
import { Event, EventCategory } from '../domain/event';
import {
  CreateEventData,
  EventRepository,
  EventSearchFilters,
  ListUpcomingOptions,
  UpdateEventData,
} from './event.repository';

function toDomainEvent(record: PrismaEvent): Event {
  return {
    id: record.id,
    eventCode: record.eventCode,
    name: record.name,
    venue: record.venue,
    category: record.category as EventCategory,
    startsAt: record.startsAt,
    ticketPrice: record.ticketPrice.toNumber(),
    seatsAvailable: record.seatsAvailable,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

/**
 * Prisma-backed EventRepository implementation.
 */
export class PrismaEventRepository implements EventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByEventCode(eventCode: string): Promise<Event | null> {
    const normalized = eventCode.trim();
    const rows = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM Event WHERE LOWER(eventCode) = LOWER(${normalized}) LIMIT 1
    `;
    if (rows.length === 0) {
      return null;
    }
    return this.findById(rows[0].id);
  }

  async findById(id: string): Promise<Event | null> {
    const record = await this.prisma.event.findUnique({
      where: { id },
    });
    return record ? toDomainEvent(record) : null;
  }

  async findUpcoming(now: Date, options?: ListUpcomingOptions): Promise<Event[]> {
    const records = await this.prisma.event.findMany({
      where: { startsAt: { gt: now } },
      orderBy: { startsAt: 'asc' },
      take: options?.limit,
      skip: options?.offset,
    });
    return records.map(toDomainEvent);
  }

  async search(filters: EventSearchFilters, now: Date): Promise<Event[]> {
    const startsAtFilter: Prisma.DateTimeFilter = { gt: now };
    if (filters.dateFrom !== undefined) {
      startsAtFilter.gte = filters.dateFrom;
    }
    if (filters.dateTo !== undefined) {
      startsAtFilter.lte = filters.dateTo;
    }

    const where: Prisma.EventWhereInput = {
      startsAt: startsAtFilter,
    };
    if (filters.name !== undefined) {
      where.name = { contains: filters.name };
    }
    if (filters.venue !== undefined) {
      where.venue = { contains: filters.venue };
    }
    if (filters.category !== undefined) {
      where.category = filters.category;
    }
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      where.ticketPrice = {
        ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
        ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
      };
    }
    const records = await this.prisma.event.findMany({
      where,
      orderBy: { startsAt: 'asc' },
    });
    return records.map(toDomainEvent);
  }

  async create(input: CreateEventData): Promise<Event> {
    try {
      const record = await this.prisma.event.create({
        data: {
          eventCode: input.eventCode,
          name: input.name,
          venue: input.venue,
          category: input.category,
          startsAt: input.startsAt,
          ticketPrice: input.ticketPrice,
          seatsAvailable: input.seatsAvailable,
        },
      });
      return toDomainEvent(record);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictError('Event code already exists', 'EVENT_CODE_ALREADY_EXISTS');
      }
      throw error;
    }
  }

  async update(id: string, data: UpdateEventData): Promise<Event> {
    try {
      const record = await this.prisma.event.update({
        where: { id },
        data,
      });
      return toDomainEvent(record);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictError('Event code already exists', 'EVENT_CODE_ALREADY_EXISTS');
      }
      throw error;
    }
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    const record = await this.prisma.event.update({
      where: { id },
      data: {
        seatsAvailable: { increment: seats },
      },
    });
    return toDomainEvent(record);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.event.delete({
      where: { id },
    });
  }
}
