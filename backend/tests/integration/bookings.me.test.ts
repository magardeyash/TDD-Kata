import request from 'supertest';
import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../../src/app';
import { authHeaderFor } from '../helpers/auth';
import { resetDb } from '../helpers/db';
import { buildCreateEventInput } from '../helpers/factories';

describe('GET /api/bookings/me', () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("returns caller's bookings newest first with event summary", async () => {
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

    const ev1 = await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'ME-1',
          name: 'First Show',
          startsAt: '2099-07-01T18:00:00.000Z',
        }),
      );
    const ev2 = await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'ME-2',
          name: 'Second Show',
          startsAt: '2099-08-01T18:00:00.000Z',
        }),
      );

    await request(app)
      .post(`/api/events/${ev1.body.id}/book`)
      .set('Authorization', aliceAuth)
      .send({ tickets: 1 });

    await request(app)
      .post(`/api/events/${ev2.body.id}/book`)
      .set('Authorization', bobAuth)
      .send({ tickets: 1 });

    await new Promise((r) => setTimeout(r, 15));

    await request(app)
      .post(`/api/events/${ev2.body.id}/book`)
      .set('Authorization', aliceAuth)
      .send({ tickets: 2 });

    const res = await request(app).get('/api/bookings/me').set('Authorization', aliceAuth);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0].event.eventCode).toBe('ME-2');
    expect(res.body[0].tickets).toBe(2);
    expect(res.body[1].event.eventCode).toBe('ME-1');
  });

  it('returns empty array for user with no bookings and 401 for anonymous', async () => {
    const app = createApp();
    const anonRes = await request(app).get('/api/bookings/me');
    expect(anonRes.status).toBe(401);

    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Empty User',
      email: 'empty@example.com',
      password: 'Password123!',
    });
    const userAuth = authHeaderFor('USER', registerRes.body.id as string);

    const emptyRes = await request(app).get('/api/bookings/me').set('Authorization', userAuth);
    expect(emptyRes.status).toBe(200);
    expect(emptyRes.body).toEqual([]);
  });
});
