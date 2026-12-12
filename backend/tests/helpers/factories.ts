import { EventCategory } from '../../src/domain/event';
import { CreateEventInput } from './fake-event-repo';

export function buildCreateEventInput(
  overrides: Partial<CreateEventInput> = {},
): CreateEventInput {
  return {
    eventCode: 'CONF-2027',
    name: 'TypeScript Summit',
    venue: 'Bengaluru Convention Centre',
    category: 'conference' as EventCategory,
    startsAt: '2027-08-20T09:00:00.000Z',
    ticketPrice: 1500,
    seatsAvailable: 200,
    ...overrides,
  };
}
