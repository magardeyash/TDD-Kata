import request from 'supertest';
import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../../src/app';
import { authHeaderFor } from '../helpers/auth';
import { resetDb, testPrisma } from '../helpers/db';
import { buildCreateEventInput } from '../helpers/factories';

describe('Booking concurrency (R7)', () => {
  beforeEach(async () => {
    await resetDb();
  });

  it('20 parallel bookings for 5 seats never oversell', async () => {
    const app = createApp();
    const adminAuth = authHeaderFor('ADMIN');

    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Concurrent User',
      email: 'concurrent@example.com',
      password: 'Password123!',
    });
    const userAuth = authHeaderFor('USER', registerRes.body.id as string);

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'CONC-5',
          seatsAvailable: 5,
          startsAt: '2099-08-20T09:00:00.000Z',
        }),
      );
    const eventId = eventRes.body.id as string;

    const responses = await Promise.all(
      Array.from({ length: 20 }, () =>
        request(app)
          .post(`/api/events/${eventId}/book`)
          .set('Authorization', userAuth)
          .send({ tickets: 1 }),
      ),
    );

    const created = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);

    expect(responses.map((r) => r.status).sort()).toEqual([
      ...Array<number>(5).fill(201),
      ...Array<number>(15).fill(409),
    ]);
    expect(created).toHaveLength(5);
    expect(conflicts).toHaveLength(15);

    const event = await testPrisma.event.findUnique({ where: { id: eventId } });
    expect(event?.seatsAvailable).toBe(0);

    const bookingsCount = await testPrisma.booking.count({
      where: { eventId, status: 'confirmed' },
    });
    expect(bookingsCount).toBe(5);
  }, 20000);

  it('concurrent double cancel restores seats only once', async () => {
    const app = createApp();
    const adminAuth = authHeaderFor('ADMIN');

    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Double Cancel User',
      email: 'double-cancel@example.com',
      password: 'Password123!',
    });
    const userAuth = authHeaderFor('USER', registerRes.body.id as string);

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'CONC-CANCEL',
          seatsAvailable: 10,
          startsAt: '2099-08-20T09:00:00.000Z',
        }),
      );
    const eventId = eventRes.body.id as string;

    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', userAuth)
      .send({ tickets: 4 });
    const bookingId = bookRes.body.id as string;

    const responses = await Promise.all(
      Array.from({ length: 10 }, () =>
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', userAuth),
      ),
    );

    expect(responses.map((r) => r.status).sort()).toEqual([
      200,
      ...Array<number>(9).fill(409),
    ]);

    const event = await testPrisma.event.findUnique({ where: { id: eventId } });
    expect(event?.seatsAvailable).toBe(10);
  }, 20000);
});
