import { Event, EventCategory } from '../domain/event';

export interface CreateEventData {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

/**
 * Persistence abstraction for events.
 */
export interface EventRepository {
  findByEventCode(eventCode: string): Promise<Event | null>;
  findById(id: string): Promise<Event | null>;
  create(input: CreateEventData): Promise<Event>;
}
