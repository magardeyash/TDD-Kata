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

export class EventService {
  constructor(private readonly events: FakeEventRepository) {}

  async create(_input: CreateEventInput): Promise<Event> {
    void this.events;
    throw new Error('Not implemented');
  }
}
