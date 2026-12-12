import request from 'supertest';
import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../../src/app';
import { authHeaderFor } from '../helpers/auth';
import { resetDb } from '../helpers/db';
import { buildCreateEventInput } from '../helpers/factories';

describe('POST /api/events/:id/add-seats', () => {
  beforeEach(async () => {
    await resetDb();
  });

  it('returns 401 when anonymous and 403 when called by USER', async () => {
    const app = createApp();
    const anonRes = await request(app).post('/api/events/some-id/add-seats').send({ seats: 10 });
    expect(anonRes.status).toBe(401);

    const userRes = await request(app)
      .post('/api/events/some-id/add-seats')
      .set('Authorization', authHeaderFor('USER'))
      .send({ seats: 10 });
    expect(userRes.status).toBe(403);
  });

  it('increments seatsAvailable for ADMIN and validates payload and unknown id', async () => {
    const app = createApp();
    const adminAuth = authHeaderFor('ADMIN');
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(buildCreateEventInput({ eventCode: 'SEATS-API-1', seatsAvailable: 50 }));

    const res = await request(app)
      .post(`/api/events/${created.body.id}/add-seats`)
      .set('Authorization', adminAuth)
      .send({ seats: 25 });

    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(75);

    const invalidRes = await request(app)
      .post(`/api/events/${created.body.id}/add-seats`)
      .set('Authorization', adminAuth)
      .send({ seats: 0 });
    expect(invalidRes.status).toBe(400);

    const notFoundRes = await request(app)
      .post('/api/events/unknown-id/add-seats')
      .set('Authorization', adminAuth)
      .send({ seats: 10 });
    expect(notFoundRes.status).toBe(404);
  });
});
