import { describe, it, expect, beforeEach } from 'vitest';
import { ConflictError, NotFoundError, ValidationError } from '../../src/domain/errors';
import { BookingService } from '../../src/services/booking.service';
import { buildCreateEventInput } from '../helpers/factories';
import { FakeBookingRepository } from '../helpers/fake-booking-repo';
import { FakeClock } from '../helpers/fake-clock';
import { FakeEventRepository } from '../helpers/fake-event-repo';

describe('BookingService', () => {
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

  it('decreases seatsAvailable and stores a confirmed booking (R4)', async () => {
    const event = await eventRepo.create({
      ...buildCreateEventInput({
        startsAt: '2027-08-20T09:00:00.000Z',
        ticketPrice: 500,
        seatsAvailable: 10,
      }),
      startsAt: new Date('2027-08-20T09:00:00.000Z'),
    });

    const booking = await service.book({
      userId: 'user-1',
      eventId: event.id,
      tickets: 3,
    });

    expect(booking.userId).toBe('user-1');
    expect(booking.eventId).toBe(event.id);
    expect(booking.tickets).toBe(3);
    expect(booking.status).toBe('confirmed');
    expect(booking.bookedAt).toEqual(new Date('2026-06-01T10:00:00.000Z'));
    expect(booking.cancelledAt).toBeNull();

    const updatedEvent = await eventRepo.findById(event.id);
    expect(updatedEvent?.seatsAvailable).toBe(7);
    expect(bookingRepo.getAll()).toHaveLength(1);
  });

  it('computes totalPrice as ticketPrice times tickets', async () => {
    const event = await eventRepo.create({
      ...buildCreateEventInput({
        startsAt: '2027-08-20T09:00:00.000Z',
        ticketPrice: 499.5,
        seatsAvailable: 10,
      }),
      startsAt: new Date('2027-08-20T09:00:00.000Z'),
    });

    const booking = await service.book({
      userId: 'user-1',
      eventId: event.id,
      tickets: 2,
    });

    expect(booking.totalPrice).toBe(999);
  });

  it('keeps old booking totalPrice unchanged after event ticketPrice is updated (R4)', async () => {
    const event = await eventRepo.create({
      ...buildCreateEventInput({
        startsAt: '2027-08-20T09:00:00.000Z',
        ticketPrice: 500,
        seatsAvailable: 10,
      }),
      startsAt: new Date('2027-08-20T09:00:00.000Z'),
    });

    const booking = await service.book({
      userId: 'user-1',
      eventId: event.id,
      tickets: 2,
    });

    await eventRepo.update(event.id, { ticketPrice: 1200 });

    const stored = bookingRepo.getAll().find((b) => b.id === booking.id);
    expect(stored?.totalPrice).toBe(1000);
  });

  it('leaves seatsAvailable unchanged when booking is rejected', async () => {
    const futureEvent = await eventRepo.create({
      ...buildCreateEventInput({
        eventCode: 'FUT-1',
        startsAt: '2027-08-20T09:00:00.000Z',
        seatsAvailable: 3,
      }),
      startsAt: new Date('2027-08-20T09:00:00.000Z'),
    });

    await expect(
      service.book({ userId: 'user-1', eventId: futureEvent.id, tickets: 4 }),
    ).rejects.toThrow(ConflictError);

    await expect(
      service.book({ userId: 'user-1', eventId: futureEvent.id, tickets: 0 }),
    ).rejects.toThrow(ValidationError);

    const pastEvent = await eventRepo.create({
      ...buildCreateEventInput({
        eventCode: 'PAST-1',
        startsAt: '2020-01-01T09:00:00.000Z',
        seatsAvailable: 5,
      }),
      startsAt: new Date('2020-01-01T09:00:00.000Z'),
    });

    await expect(
      service.book({ userId: 'user-1', eventId: pastEvent.id, tickets: 1 }),
    ).rejects.toThrow(ConflictError);

    expect((await eventRepo.findById(futureEvent.id))?.seatsAvailable).toBe(3);
    expect((await eventRepo.findById(pastEvent.id))?.seatsAvailable).toBe(5);
    expect(bookingRepo.getAll()).toHaveLength(0);
  });

  it('throws NotFoundError when event does not exist', async () => {
    await expect(
      service.book({ userId: 'user-1', eventId: 'missing-event', tickets: 1 }),
    ).rejects.toThrow(NotFoundError);
  });

  describe('listForUser', () => {
    it("returns only the caller's bookings, newest first, with event summary", async () => {
      const eventA = await eventRepo.create({
        ...buildCreateEventInput({
          eventCode: 'EVT-A',
          name: 'First Event',
          startsAt: '2027-08-20T09:00:00.000Z',
        }),
        startsAt: new Date('2027-08-20T09:00:00.000Z'),
      });
      const eventB = await eventRepo.create({
        ...buildCreateEventInput({
          eventCode: 'EVT-B',
          name: 'Second Event',
          startsAt: '2027-09-20T09:00:00.000Z',
        }),
        startsAt: new Date('2027-09-20T09:00:00.000Z'),
      });

      clock.setNow(new Date('2026-06-01T10:00:00.000Z'));
      const first = await service.book({ userId: 'user-1', eventId: eventA.id, tickets: 1 });

      clock.setNow(new Date('2026-06-01T11:00:00.000Z'));
      await service.book({ userId: 'user-2', eventId: eventA.id, tickets: 1 });

      clock.setNow(new Date('2026-06-01T12:00:00.000Z'));
      const second = await service.book({ userId: 'user-1', eventId: eventB.id, tickets: 2 });

      const results = await service.listForUser('user-1');
      expect(results).toHaveLength(2);
      expect(results.map((b) => b.id)).toEqual([second.id, first.id]);
      expect(results[0].event.eventCode).toBe('EVT-B');
      expect(results[1].event.eventCode).toBe('EVT-A');
    });
  });
});
