import { Event as PrismaEvent, PrismaClient } from '@prisma/client';
import { Event, EventCategory } from '../domain/event';
import { CreateEventData, EventRepository } from './event.repository';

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
    const record = await this.prisma.event.findUnique({
      where: { eventCode: eventCode.trim() },
    });
    return record ? toDomainEvent(record) : null;
  }

  async findById(id: string): Promise<Event | null> {
    const record = await this.prisma.event.findUnique({
      where: { id },
    });
    return record ? toDomainEvent(record) : null;
  }

  async create(input: CreateEventData): Promise<Event> {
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
  }
}
