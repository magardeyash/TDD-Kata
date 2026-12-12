import { describe, it, expect, beforeEach } from 'vitest';
import { ConflictError, ForbiddenError, NotFoundError } from '../../src/domain/errors';
import { BookingService } from '../../src/services/booking.service';
import { buildCreateEventInput } from '../helpers/factories';
import { FakeBookingRepository } from '../helpers/fake-booking-repo';
import { FakeClock } from '../helpers/fake-clock';
import { FakeEventRepository } from '../helpers/fake-event-repo';

describe('BookingService.cancel', () => {
  let bookingRepo: FakeBookingRepository;
  let eventRepo: FakeEventRepository;
  let clock: FakeClock;
  let service: BookingService;

  beforeEach(() => {
    eventRepo = new FakeEventRepository();
    bookingRepo = new FakeBookingRepository(eventRepo);
    clock = new FakeClock(new Date('2026-06-01T10:00:00.000Z'));
    service = new BookingService(bookingRepo, eventRepo, clock);
  });

  it('allows owner to cancel and sets status to cancelled with cancelledAt (R5)', async () => {
    const event = await eventRepo.create({
      ...buildCreateEventInput({
        startsAt: '2027-08-20T09:00:00.000Z',
        seatsAvailable: 10,
      }),
      startsAt: new Date('2027-08-20T09:00:00.000Z'),
    });

    const booking = await service.book({
      userId: 'user-1',
      eventId: event.id,
      tickets: 2,
    });

    const cancelTime = new Date('2026-06-02T12:00:00.000Z');
    clock.setNow(cancelTime);

    const cancelled = await service.cancel(booking.id, 'user-1');
    expect(cancelled.status).toBe('cancelled');
    expect(cancelled.cancelledAt).toEqual(cancelTime);
  });

  it('restores tickets to event seatsAvailable', async () => {
    const event = await eventRepo.create({
      ...buildCreateEventInput({
        startsAt: '2027-08-20T09:00:00.000Z',
        seatsAvailable: 10,
      }),
      startsAt: new Date('2027-08-20T09:00:00.000Z'),
    });

    const booking = await service.book({
      userId: 'user-1',
      eventId: event.id,
      tickets: 3,
    });
    expect((await eventRepo.findById(event.id))?.seatsAvailable).toBe(7);

    await service.cancel(booking.id, 'user-1');
    expect((await eventRepo.findById(event.id))?.seatsAvailable).toBe(10);
  });

  it('forbids another user from cancelling and leaves seats unchanged', async () => {
    const event = await eventRepo.create({
      ...buildCreateEventInput({
        startsAt: '2027-08-20T09:00:00.000Z',
        seatsAvailable: 10,
      }),
      startsAt: new Date('2027-08-20T09:00:00.000Z'),
    });

    const booking = await service.book({
      userId: 'user-1',
      eventId: event.id,
      tickets: 3,
    });

    await expect(service.cancel(booking.id, 'user-2')).rejects.toThrow(ForbiddenError);
    expect((await eventRepo.findById(event.id))?.seatsAvailable).toBe(7);
  });

  it('rejects cancelling twice and restores seats only once', async () => {
    const event = await eventRepo.create({
      ...buildCreateEventInput({
        startsAt: '2027-08-20T09:00:00.000Z',
        seatsAvailable: 10,
      }),
      startsAt: new Date('2027-08-20T09:00:00.000Z'),
    });

    const booking = await service.book({
      userId: 'user-1',
      eventId: event.id,
      tickets: 3,
    });

    await service.cancel(booking.id, 'user-1');
    await expect(service.cancel(booking.id, 'user-1')).rejects.toThrow(ConflictError);
    expect((await eventRepo.findById(event.id))?.seatsAvailable).toBe(10);
  });

  it('rejects cancelling once the event has started', async () => {
    const startsAt = new Date('2026-06-10T18:00:00.000Z');
    const event = await eventRepo.create({
      ...buildCreateEventInput({
        startsAt: startsAt.toISOString(),
        seatsAvailable: 10,
      }),
      startsAt,
    });

    const booking = await service.book({
      userId: 'user-1',
      eventId: event.id,
      tickets: 2,
    });

    clock.setNow(startsAt);
    await expect(service.cancel(booking.id, 'user-1')).rejects.toThrow(ConflictError);
    expect((await eventRepo.findById(event.id))?.seatsAvailable).toBe(8);
  });

  it('throws NotFoundError when booking does not exist', async () => {
    await expect(service.cancel('missing-booking', 'user-1')).rejects.toThrow(NotFoundError);
  });
});
