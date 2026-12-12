import request from 'supertest';
import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../../src/app';
import { authHeaderFor } from '../helpers/auth';
import { resetDb, testPrisma } from '../helpers/db';
import { buildCreateEventInput } from '../helpers/factories';

describe('POST /api/events/:id/book', () => {
  beforeEach(async () => {
    await resetDb();
  });

  it('returns 201 with confirmed booking and decrements event seats', async () => {
    const app = createApp();
    const adminAuth = authHeaderFor('ADMIN');

    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });
    const userId = registerRes.body.id as string;
    const userAuth = authHeaderFor('USER', userId);

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'BOOK-1',
          ticketPrice: 500,
          seatsAvailable: 10,
          startsAt: '2099-08-20T09:00:00.000Z',
        }),
      );
    const eventId = eventRes.body.id as string;

    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', userAuth)
      .send({ tickets: 2 });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body).toMatchObject({
      userId,
      eventId,
      tickets: 2,
      totalPrice: 1000,
      status: 'confirmed',
      cancelledAt: null,
    });
    expect(bookRes.body.id).toBeTruthy();
    expect(bookRes.body.bookedAt).toBeTruthy();

    const updatedEvent = await testPrisma.event.findUnique({ where: { id: eventId } });
    expect(updatedEvent?.seatsAvailable).toBe(8);
  });

  it('returns 400 for invalid tickets and 409 when exceeding seats, leaving seats unchanged', async () => {
    const app = createApp();
    const adminAuth = authHeaderFor('ADMIN');

    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password123!',
    });
    const userAuth = authHeaderFor('USER', registerRes.body.id as string);

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'BOOK-VAL',
          seatsAvailable: 3,
          startsAt: '2099-08-20T09:00:00.000Z',
        }),
      );
    const eventId = eventRes.body.id as string;

    const zeroRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', userAuth)
      .send({ tickets: 0 });
    expect(zeroRes.status).toBe(400);
    expect(zeroRes.body.error.code).toBe('VALIDATION_ERROR');

    const decimalRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', userAuth)
      .send({ tickets: 1.5 });
    expect(decimalRes.status).toBe(400);

    const stringRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', userAuth)
      .send({ tickets: '2' });
    expect(stringRes.status).toBe(400);

    const missingRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', userAuth)
      .send({});
    expect(missingRes.status).toBe(400);

    const tooManyRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', userAuth)
      .send({ tickets: 4 });
    expect(tooManyRes.status).toBe(409);
    expect(tooManyRes.body.error.code).toBe('INSUFFICIENT_SEATS');

    const unchanged = await testPrisma.event.findUnique({ where: { id: eventId } });
    expect(unchanged?.seatsAvailable).toBe(3);
  });

  it('returns 409 for past event, 401 for anonymous, and 404 for unknown event', async () => {
    const app = createApp();
    const adminAuth = authHeaderFor('ADMIN');

    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Carol',
      email: 'carol@example.com',
      password: 'Password123!',
    });
    const userAuth = authHeaderFor('USER', registerRes.body.id as string);

    const pastEventRes = await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'BOOK-PAST',
          startsAt: '2020-01-01T09:00:00.000Z',
        }),
      );

    const pastRes = await request(app)
      .post(`/api/events/${pastEventRes.body.id}/book`)
      .set('Authorization', userAuth)
      .send({ tickets: 1 });
    expect(pastRes.status).toBe(409);
    expect(pastRes.body.error.code).toBe('EVENT_ALREADY_STARTED');

    const anonRes = await request(app)
      .post(`/api/events/${pastEventRes.body.id}/book`)
      .send({ tickets: 1 });
    expect(anonRes.status).toBe(401);

    const missingRes = await request(app)
      .post('/api/events/non-existent-id/book')
      .set('Authorization', userAuth)
      .send({ tickets: 1 });
    expect(missingRes.status).toBe(404);
    expect(missingRes.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('booking the last seats makes the next booking fail as sold out', async () => {
    const app = createApp();
    const adminAuth = authHeaderFor('ADMIN');

    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Dave',
      email: 'dave@example.com',
      password: 'Password123!',
    });
    const userAuth = authHeaderFor('USER', registerRes.body.id as string);

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'BOOK-LAST',
          seatsAvailable: 2,
          startsAt: '2099-08-20T09:00:00.000Z',
        }),
      );
    const eventId = eventRes.body.id as string;

    const first = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', userAuth)
      .send({ tickets: 2 });
    expect(first.status).toBe(201);

    const second = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', userAuth)
      .send({ tickets: 1 });
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('INSUFFICIENT_SEATS');
  });
});
