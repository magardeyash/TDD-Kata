import request from 'supertest';
import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../../src/app';
import { authHeaderFor } from '../helpers/auth';
import { resetDb, testPrisma } from '../helpers/db';
import { buildCreateEventInput } from '../helpers/factories';

describe('POST /api/bookings/:id/cancel', () => {
  beforeEach(async () => {
    await resetDb();
  });

  it('returns 200 on owner cancel, 403 for other user, 409 on double cancel, 404 for unknown, 401 anonymous', async () => {
    const app = createApp();
    const adminAuth = authHeaderFor('ADMIN');

    const aliceRes = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });
    const bobRes = await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password123!',
    });
    const aliceAuth = authHeaderFor('USER', aliceRes.body.id as string);
    const bobAuth = authHeaderFor('USER', bobRes.body.id as string);

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'CANC-1',
          seatsAvailable: 10,
          startsAt: '2099-08-20T09:00:00.000Z',
        }),
      );
    const eventId = eventRes.body.id as string;

    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', aliceAuth)
      .send({ tickets: 3 });
    const bookingId = bookRes.body.id as string;

    const anonRes = await request(app).post(`/api/bookings/${bookingId}/cancel`);
    expect(anonRes.status).toBe(401);

    const forbiddenRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', bobAuth);
    expect(forbiddenRes.status).toBe(403);
    expect((await testPrisma.event.findUnique({ where: { id: eventId } }))?.seatsAvailable).toBe(7);

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', aliceAuth);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.status).toBe('cancelled');
    expect(cancelRes.body.cancelledAt).toBeTruthy();
    expect((await testPrisma.event.findUnique({ where: { id: eventId } }))?.seatsAvailable).toBe(
      10,
    );

    const doubleRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', aliceAuth);
    expect(doubleRes.status).toBe(409);
    expect(doubleRes.body.error.code).toBe('BOOKING_ALREADY_CANCELLED');
    expect((await testPrisma.event.findUnique({ where: { id: eventId } }))?.seatsAvailable).toBe(
      10,
    );

    const notFoundRes = await request(app)
      .post('/api/bookings/missing-booking/cancel')
      .set('Authorization', aliceAuth);
    expect(notFoundRes.status).toBe(404);
    expect(notFoundRes.body.error.code).toBe('BOOKING_NOT_FOUND');
  });

  it('book, cancel, rebook cycle keeps seat counts consistent', async () => {
    const app = createApp();
    const adminAuth = authHeaderFor('ADMIN');

    const userRes = await request(app).post('/api/auth/register').send({
      name: 'Cycle User',
      email: 'cycle@example.com',
      password: 'Password123!',
    });
    const userAuth = authHeaderFor('USER', userRes.body.id as string);

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'CYCLE-1',
          seatsAvailable: 5,
          startsAt: '2099-08-20T09:00:00.000Z',
        }),
      );
    const eventId = eventRes.body.id as string;

    const firstBook = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', userAuth)
      .send({ tickets: 4 });
    expect(firstBook.status).toBe(201);
    expect((await testPrisma.event.findUnique({ where: { id: eventId } }))?.seatsAvailable).toBe(1);

    const cancel = await request(app)
      .post(`/api/bookings/${firstBook.body.id}/cancel`)
      .set('Authorization', userAuth);
    expect(cancel.status).toBe(200);
    expect((await testPrisma.event.findUnique({ where: { id: eventId } }))?.seatsAvailable).toBe(5);

    const rebook = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', userAuth)
      .send({ tickets: 5 });
    expect(rebook.status).toBe(201);
    expect((await testPrisma.event.findUnique({ where: { id: eventId } }))?.seatsAvailable).toBe(0);
  });
});
