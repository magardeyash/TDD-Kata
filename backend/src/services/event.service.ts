import { ConflictError, NotFoundError, ValidationError } from '../domain/errors';
import { Event, EventCategory } from '../domain/event';
import { EventRepository, ListUpcomingOptions, UpdateEventData } from '../repositories/event.repository';
import { Clock, SystemClock } from '../utils/clock';

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string | Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  startsAt?: string | Date;
  ticketPrice?: number;
}

/**
 * Application service handling event lifecycle operations.
 */
export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock = new SystemClock(),
  ) {}

  /**
   * Lists upcoming events sorted by startsAt ascending (R9).
   */
  async listUpcoming(options?: ListUpcomingOptions): Promise<Event[]> {
    return this.events.findUpcoming(this.clock.now(), options);
  }

  /**
   * Creates a new event after verifying eventCode uniqueness (R1).
   */
  async create(input: CreateEventInput): Promise<Event> {
    const eventCode = input.eventCode.trim();
    const existing = await this.events.findByEventCode(eventCode);
    if (existing) {
      throw new ConflictError('Event code already exists', 'EVENT_CODE_ALREADY_EXISTS');
    }

    return this.events.create({
      eventCode,
      name: input.name.trim(),
      venue: input.venue.trim(),
      category: input.category,
      startsAt: input.startsAt instanceof Date ? input.startsAt : new Date(input.startsAt),
      ticketPrice: input.ticketPrice,
      seatsAvailable: input.seatsAvailable,
    });
  }

  /**
   * Updates only the provided fields of an existing event.
   */
  async update(id: string, input: UpdateEventInput): Promise<Event> {
    const existing = await this.events.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    const data: UpdateEventData = {};
    if (input.eventCode !== undefined) {
      const eventCode = input.eventCode.trim();
      const existingWithCode = await this.events.findByEventCode(eventCode);
      if (existingWithCode && existingWithCode.id !== id) {
        throw new ConflictError('Event code already exists', 'EVENT_CODE_ALREADY_EXISTS');
      }
      data.eventCode = eventCode;
    }
    if (input.name !== undefined) data.name = input.name.trim();
    if (input.venue !== undefined) data.venue = input.venue.trim();
    if (input.category !== undefined) data.category = input.category;
    if (input.startsAt !== undefined) {
      data.startsAt = input.startsAt instanceof Date ? input.startsAt : new Date(input.startsAt);
    }
    if (input.ticketPrice !== undefined) data.ticketPrice = input.ticketPrice;

    return this.events.update(id, data);
  }

  /**
   * Deletes an existing event by id.
   */
  async delete(id: string): Promise<void> {
    const existing = await this.events.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }
    await this.events.delete(id);
  }

  /**
   * Increments seatsAvailable for an event (R8).
   */
  async addSeats(id: string, seats: number): Promise<Event> {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new ValidationError('Seats to add must be an integer >= 1', [
        { field: 'seats', message: 'Must be an integer >= 1' },
      ]);
    }
    const existing = await this.events.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }
    return this.events.addSeats(id, seats);
  }
}
