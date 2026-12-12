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
});
