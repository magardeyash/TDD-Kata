import { Event, EventCategory } from '../../src/domain/event';

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string | Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export class FakeEventRepository {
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

  async create(input: {
    eventCode: string;
    name: string;
    venue: string;
    category: EventCategory;
    startsAt: Date;
    ticketPrice: number;
    seatsAvailable: number;
  }): Promise<Event> {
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
