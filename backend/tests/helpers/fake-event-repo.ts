import { Event, EventCategory } from '../../src/domain/event';
import {
  CreateEventData,
  EventRepository,
  ListUpcomingOptions,
} from '../../src/repositories/event.repository';

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string | Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export class FakeEventRepository implements EventRepository {
  private events: Event[] = [];
  private nextId = 1;

  async findByEventCode(eventCode: string): Promise<Event | null> {
    const normalized = eventCode.trim().toLowerCase();
    return (
      this.events.find((event) => event.eventCode.trim().toLowerCase() === normalized) ?? null
    );
  }

  async findById(id: string): Promise<Event | null> {
    return this.events.find((event) => event.id === id) ?? null;
  }

  async findUpcoming(now: Date, options?: ListUpcomingOptions): Promise<Event[]> {
    const sorted = this.events
      .filter((event) => event.startsAt.getTime() > now.getTime())
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());

    const start = options?.offset ?? 0;
    const end = options?.limit !== undefined ? start + options.limit : undefined;
    return sorted.slice(start, end);
  }

  async create(input: CreateEventData): Promise<Event> {
    const now = new Date('2026-06-01T10:00:00.000Z');
    const event: Event = {
      id: `event-${this.nextId++}`,
      eventCode: input.eventCode,
      name: input.name,
      venue: input.venue,
      category: input.category,
      startsAt: input.startsAt,
      ticketPrice: input.ticketPrice,
      seatsAvailable: input.seatsAvailable,
      createdAt: now,
      updatedAt: now,
    };
    this.events.push(event);
    return event;
  }

  getAll(): Event[] {
    return [...this.events];
  }
}
