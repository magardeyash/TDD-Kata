import { ConflictError, NotFoundError, ValidationError } from '../domain/errors';
import { Event, EventCategory } from '../domain/event';
import {
  EventRepository,
  EventSearchFilters,
  ListUpcomingOptions,
  UpdateEventData,
} from '../repositories/event.repository';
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

function toUtcDate(value: string | Date): Date {
  return value instanceof Date ? value : new Date(value);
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
   * Searches upcoming events using optional combinable filters, sorted by startsAt ascending.
   */
  async search(filters: EventSearchFilters): Promise<Event[]> {
    return this.events.search(filters, this.clock.now());
  }

  /**
   * Creates a new event after verifying eventCode uniqueness (R1).
   */
  async create(input: CreateEventInput): Promise<Event> {
    const eventCode = input.eventCode.trim();
    await this.assertEventCodeAvailable(eventCode);

    return this.events.create({
      eventCode,
      name: input.name.trim(),
      venue: input.venue.trim(),
      category: input.category,
      startsAt: toUtcDate(input.startsAt),
      ticketPrice: input.ticketPrice,
      seatsAvailable: input.seatsAvailable,
    });
  }

  /**
   * Updates only the provided fields of an existing event.
   */
  async update(id: string, input: UpdateEventInput): Promise<Event> {
    await this.requireEvent(id);

    const data: UpdateEventData = {};
    if (input.eventCode !== undefined) {
      const eventCode = input.eventCode.trim();
      await this.assertEventCodeAvailable(eventCode, id);
      data.eventCode = eventCode;
    }
    if (input.name !== undefined) data.name = input.name.trim();
    if (input.venue !== undefined) data.venue = input.venue.trim();
    if (input.category !== undefined) data.category = input.category;
    if (input.startsAt !== undefined) data.startsAt = toUtcDate(input.startsAt);
    if (input.ticketPrice !== undefined) data.ticketPrice = input.ticketPrice;

    return this.events.update(id, data);
  }

  /**
   * Deletes an existing event by id if it has no confirmed bookings.
   */
  async delete(id: string): Promise<void> {
    await this.requireEvent(id);
    if (await this.events.hasConfirmedBookings(id)) {
      throw new ConflictError(
        'Cannot delete an event with confirmed bookings',
        'EVENT_HAS_CONFIRMED_BOOKINGS',
      );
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
    await this.requireEvent(id);
    return this.events.addSeats(id, seats);
  }

  private async requireEvent(id: string): Promise<Event> {
    const existing = await this.events.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }
    return existing;
  }

  private async assertEventCodeAvailable(eventCode: string, excludeId?: string): Promise<void> {
    const existing = await this.events.findByEventCode(eventCode);
    if (existing && existing.id !== excludeId) {
      throw new ConflictError('Event code already exists', 'EVENT_CODE_ALREADY_EXISTS');
    }
  }
}
