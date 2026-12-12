import { Event, EventCategory } from '../domain/event';
import { FakeEventRepository } from '../../tests/helpers/fake-event-repo';

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string | Date;
  ticketPrice: number;
  seatsAvailable: number;
}

/**
 * Application service handling event lifecycle operations.
 */
export class EventService {
  constructor(private readonly events: FakeEventRepository) {}

  /**
   * Creates a new event with the provided details.
   */
  async create(input: CreateEventInput): Promise<Event> {
    return this.events.create({
      eventCode: input.eventCode.trim(),
      name: input.name.trim(),
      venue: input.venue.trim(),
      category: input.category,
      startsAt: input.startsAt instanceof Date ? input.startsAt : new Date(input.startsAt),
      ticketPrice: input.ticketPrice,
      seatsAvailable: input.seatsAvailable,
    });
  }
}
