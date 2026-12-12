import { ConflictError } from '../domain/errors';
import { Event, EventCategory } from '../domain/event';
import { EventRepository, ListUpcomingOptions } from '../repositories/event.repository';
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
  async update(_id: string, _input: UpdateEventInput): Promise<Event> {
    throw new Error('Not implemented');
  }
}
