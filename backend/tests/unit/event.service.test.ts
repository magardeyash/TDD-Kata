import { describe, it, expect } from 'vitest';
import { ConflictError } from '../../src/domain/errors';
import { EventService } from '../../src/services/event.service';
import { FakeEventRepository } from '../helpers/fake-event-repo';
import { buildCreateEventInput } from '../helpers/factories';

describe('EventService', () => {
  it('creates and stores an event with all fields', async () => {
    const eventRepo = new FakeEventRepository();
    const service = new EventService(eventRepo);
    const input = buildCreateEventInput({
      eventCode: 'ROCK-2027',
      name: 'Rock Night',
      venue: 'Delhi Stadium',
      category: 'concert',
      startsAt: '2027-09-10T19:30:00.000Z',
      ticketPrice: 750,
      seatsAvailable: 500,
    });

    const created = await service.create(input);

    expect(created.id).toBeDefined();
    expect(created.eventCode).toBe('ROCK-2027');
    expect(created.name).toBe('Rock Night');
    expect(created.venue).toBe('Delhi Stadium');
    expect(created.category).toBe('concert');
    expect(created.startsAt).toEqual(new Date('2027-09-10T19:30:00.000Z'));
    expect(created.ticketPrice).toBe(750);
    expect(created.seatsAvailable).toBe(500);
    expect(created.createdAt).toBeInstanceOf(Date);
    expect(created.updatedAt).toBeInstanceOf(Date);

    const stored = await eventRepo.findById(created.id);
    expect(stored).toEqual(created);
  });

  it('rejects duplicate eventCode ignoring case (R1)', async () => {
    const eventRepo = new FakeEventRepository();
    const service = new EventService(eventRepo);

    await service.create(buildCreateEventInput({ eventCode: 'ROCK-2027' }));

    await expect(
      service.create(buildCreateEventInput({ eventCode: 'rock-2027', name: 'Duplicate' })),
    ).rejects.toThrow(ConflictError);

    expect(eventRepo.getAll()).toHaveLength(1);
  });
});
