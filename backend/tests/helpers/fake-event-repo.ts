import { Event, EventCategory } from '../../src/domain/event';
import {
  CreateEventData,
  EventRepository,
  EventSearchFilters,
  ListUpcomingOptions,
  UpdateEventData,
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

  async search(filters: EventSearchFilters, now: Date): Promise<Event[]> {
    return this.events
      .filter((event) => {
        if (event.startsAt.getTime() <= now.getTime()) {
          return false;
        }
        if (
          filters.name !== undefined &&
          !event.name.toLowerCase().includes(filters.name.toLowerCase())
        ) {
          return false;
        }
        if (
          filters.venue !== undefined &&
          !event.venue.toLowerCase().includes(filters.venue.toLowerCase())
        ) {
          return false;
        }
        if (filters.category !== undefined && event.category !== filters.category) {
          return false;
        }
        if (
          filters.dateFrom !== undefined &&
          event.startsAt.getTime() < filters.dateFrom.getTime()
        ) {
          return false;
        }
        if (
          filters.dateTo !== undefined &&
          event.startsAt.getTime() > filters.dateTo.getTime()
        ) {
          return false;
        }
        if (filters.minPrice !== undefined && event.ticketPrice < filters.minPrice) {
          return false;
        }
        if (filters.maxPrice !== undefined && event.ticketPrice > filters.maxPrice) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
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

  async update(id: string, data: UpdateEventData): Promise<Event> {
    const index = this.events.findIndex((event) => event.id === id);
    if (index === -1) {
      throw new Error(`Event ${id} not found`);
    }
    const existing = this.events[index];
    const updated: Event = {
      ...existing,
      ...data,
      updatedAt: new Date('2026-06-01T10:05:00.000Z'),
    };
    this.events[index] = updated;
    return updated;
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    const index = this.events.findIndex((event) => event.id === id);
    if (index === -1) {
      throw new Error(`Event ${id} not found`);
    }
    const existing = this.events[index];
    const updated: Event = {
      ...existing,
      seatsAvailable: existing.seatsAvailable + seats,
      updatedAt: new Date('2026-06-01T10:10:00.000Z'),
    };
    this.events[index] = updated;
    return updated;
  }

  async hasConfirmedBookings(_eventId: string): Promise<boolean> {
    return false;
  }

  async delete(id: string): Promise<void> {
    this.events = this.events.filter((event) => event.id !== id);
  }

  getAll(): Event[] {
    return [...this.events];
  }
}
