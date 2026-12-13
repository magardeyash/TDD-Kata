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

export interface UpdateEventData {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  startsAt?: Date;
  ticketPrice?: number;
}

export interface ListUpcomingOptions {
  limit?: number;
  offset?: number;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: EventCategory;
  dateFrom?: Date;
  dateTo?: Date;
  minPrice?: number;
  maxPrice?: number;
}

/**
 * Persistence abstraction for events.
 */
export interface EventRepository {
  findByEventCode(eventCode: string): Promise<Event | null>;
  findById(id: string): Promise<Event | null>;
  findUpcoming(now: Date, options?: ListUpcomingOptions): Promise<Event[]>;
  search(filters: EventSearchFilters, now: Date): Promise<Event[]>;
  create(input: CreateEventData): Promise<Event>;
  update(id: string, data: UpdateEventData): Promise<Event>;
  addSeats(id: string, seats: number): Promise<Event>;
  hasConfirmedBookings(eventId: string): Promise<boolean>;
  delete(id: string): Promise<void>;
}
