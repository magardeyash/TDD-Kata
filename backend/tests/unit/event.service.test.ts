import { describe, it, expect } from 'vitest';
import { ConflictError, NotFoundError, ValidationError } from '../../src/domain/errors';
import { EventService } from '../../src/services/event.service';
import { FakeClock } from '../helpers/fake-clock';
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

  it('lists only future events sorted by startsAt ascending using Clock (R9)', async () => {
    const eventRepo = new FakeEventRepository();
    const clock = new FakeClock(new Date('2026-06-01T10:00:00.000Z'));
    const service = new EventService(eventRepo, clock);

    await service.create(
      buildCreateEventInput({ eventCode: 'PAST-1', startsAt: '2026-05-01T10:00:00.000Z' }),
    );
    await service.create(
      buildCreateEventInput({ eventCode: 'NOW-1', startsAt: '2026-06-01T10:00:00.000Z' }),
    );
    const later = await service.create(
      buildCreateEventInput({ eventCode: 'FUT-2', startsAt: '2026-08-01T10:00:00.000Z' }),
    );
    const earlier = await service.create(
      buildCreateEventInput({ eventCode: 'FUT-1', startsAt: '2026-07-01T10:00:00.000Z' }),
    );

    const upcoming = await service.listUpcoming();
    expect(upcoming.map((e) => e.id)).toEqual([earlier.id, later.id]);
  });

  it('updates only the provided fields and preserves others', async () => {
    const eventRepo = new FakeEventRepository();
    const service = new EventService(eventRepo);
    const created = await service.create(
      buildCreateEventInput({
        eventCode: 'ORIG-1',
        name: 'Original Name',
        venue: 'Original Venue',
        ticketPrice: 500,
      }),
    );

    const updated = await service.update(created.id, {
      name: 'Updated Name',
      ticketPrice: 750,
    });

    expect(updated.id).toBe(created.id);
    expect(updated.eventCode).toBe('ORIG-1');
    expect(updated.name).toBe('Updated Name');
    expect(updated.venue).toBe('Original Venue');
    expect(updated.ticketPrice).toBe(750);
    expect(updated.seatsAvailable).toBe(created.seatsAvailable);
  });

  it('rejects updating eventCode to one owned by another event, but allows its own code (R1)', async () => {
    const eventRepo = new FakeEventRepository();
    const service = new EventService(eventRepo);
    const eventA = await service.create(buildCreateEventInput({ eventCode: 'CODE-A' }));
    const eventB = await service.create(buildCreateEventInput({ eventCode: 'CODE-B' }));

    await expect(service.update(eventB.id, { eventCode: 'code-a' })).rejects.toThrow(ConflictError);

    const storedB = await eventRepo.findById(eventB.id);
    expect(storedB?.eventCode).toBe('CODE-B');

    const updatedA = await service.update(eventA.id, { eventCode: 'code-a', name: 'Renamed A' });
    expect(updatedA.eventCode).toBe('code-a');
    expect(updatedA.name).toBe('Renamed A');
  });

  it('throws NotFoundError when updating an unknown event id', async () => {
    const eventRepo = new FakeEventRepository();
    const service = new EventService(eventRepo);

    await expect(service.update('non-existent-id', { name: 'New Name' })).rejects.toThrow(
      NotFoundError,
    );
  });

  it('deletes an existing event and throws NotFoundError for unknown id', async () => {
    const eventRepo = new FakeEventRepository();
    const service = new EventService(eventRepo);
    const created = await service.create(buildCreateEventInput({ eventCode: 'DEL-1' }));

    await service.delete(created.id);
    expect(await eventRepo.findById(created.id)).toBeNull();

    await expect(service.delete('unknown-id')).rejects.toThrow(NotFoundError);
  });

  it('addSeats increases seatsAvailable and throws NotFoundError for unknown id (R8)', async () => {
    const eventRepo = new FakeEventRepository();
    const service = new EventService(eventRepo);
    const created = await service.create(
      buildCreateEventInput({ eventCode: 'SEATS-1', seatsAvailable: 20 }),
    );

    const updated = await service.addSeats(created.id, 30);
    expect(updated.seatsAvailable).toBe(50);

    await expect(service.addSeats('unknown-id', 10)).rejects.toThrow(NotFoundError);
  });

  it('addSeats rejects 0, negative, and decimal seat counts (R8)', async () => {
    const eventRepo = new FakeEventRepository();
    const service = new EventService(eventRepo);
    const created = await service.create(
      buildCreateEventInput({ eventCode: 'SEATS-VAL', seatsAvailable: 20 }),
    );

    await expect(service.addSeats(created.id, 0)).rejects.toThrow(ValidationError);
    await expect(service.addSeats(created.id, -5)).rejects.toThrow(ValidationError);
    await expect(service.addSeats(created.id, 2.5)).rejects.toThrow(ValidationError);

    const stored = await eventRepo.findById(created.id);
    expect(stored?.seatsAvailable).toBe(20);
  });

  it('update applies venue, category, and Date startsAt fields', async () => {
    const eventRepo = new FakeEventRepository();
    const service = new EventService(eventRepo);
    const created = await service.create(
      buildCreateEventInput({ eventCode: 'UPD-FIELDS' }),
    );
    const nextDate = new Date('2027-12-01T19:00:00.000Z');

    const updated = await service.update(created.id, {
      venue: '  New Stadium  ',
      category: 'sports',
      startsAt: nextDate,
    });

    expect(updated.venue).toBe('New Stadium');
    expect(updated.category).toBe('sports');
    expect(updated.startsAt).toEqual(nextDate);
  });
});
