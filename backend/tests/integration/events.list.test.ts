import request from 'supertest';
import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../../src/app';
import { authHeaderFor } from '../helpers/auth';
import { resetDb } from '../helpers/db';
import { buildCreateEventInput } from '../helpers/factories';

describe('GET /api/events', () => {
  beforeEach(async () => {
    await resetDb();
  });

  it('returns 401 when unauthenticated', async () => {
    const app = createApp();
    const response = await request(app).get('/api/events');
    expect(response.status).toBe(401);
  });

  it('returns a plain JSON array of upcoming events sorted by date and supports limit/offset', async () => {
    const app = createApp();
    const adminAuth = authHeaderFor('ADMIN');
    const userAuth = authHeaderFor('USER');

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(buildCreateEventInput({ eventCode: 'PAST-1', startsAt: '2020-01-01T10:00:00.000Z' }));

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(buildCreateEventInput({ eventCode: 'FUT-2', startsAt: '2099-08-01T10:00:00.000Z' }));

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(buildCreateEventInput({ eventCode: 'FUT-1', startsAt: '2099-06-01T10:00:00.000Z' }));

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(buildCreateEventInput({ eventCode: 'FUT-3', startsAt: '2099-10-01T10:00:00.000Z' }));

    const response = await request(app).get('/api/events').set('Authorization', userAuth);
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      'FUT-1',
      'FUT-2',
      'FUT-3',
    ]);

    const paged = await request(app)
      .get('/api/events?limit=1&offset=1')
      .set('Authorization', userAuth);
    expect(paged.status).toBe(200);
    expect(paged.body.map((e: { eventCode: string }) => e.eventCode)).toEqual(['FUT-2']);
  });
});
