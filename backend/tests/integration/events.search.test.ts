import request from 'supertest';
import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../../src/app';
import { authHeaderFor } from '../helpers/auth';
import { resetDb } from '../helpers/db';
import { buildCreateEventInput } from '../helpers/factories';

describe('GET /api/events/search', () => {
  beforeEach(async () => {
    await resetDb();
  });

  it('returns 401 when unauthenticated', async () => {
    const app = createApp();
    const response = await request(app).get('/api/events/search?name=rock');
    expect(response.status).toBe(401);
  });

  it('filters by name using partial, case-insensitive matching', async () => {
    const app = createApp();
    const adminAuth = authHeaderFor('ADMIN');
    const userAuth = authHeaderFor('USER');

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'ROCK-1',
          name: 'Indie Rock Night',
          startsAt: '2099-08-10T18:00:00.000Z',
        }),
      );

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'ROCK-2',
          name: 'Acoustic ROCK Jam',
          startsAt: '2099-07-10T18:00:00.000Z',
        }),
      );

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'JAZZ-1',
          name: 'Jazz Evening',
          startsAt: '2099-06-10T18:00:00.000Z',
        }),
      );

    const response = await request(app)
      .get('/api/events/search?name=rock')
      .set('Authorization', userAuth);

    expect(response.status).toBe(200);
    expect(response.body.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      'ROCK-2',
      'ROCK-1',
    ]);
  });

  it('filters by venue using partial, case-insensitive matching', async () => {
    const app = createApp();
    const adminAuth = authHeaderFor('ADMIN');
    const userAuth = authHeaderFor('USER');

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'VEN-1',
          venue: 'Mumbai Dome',
          startsAt: '2099-07-01T18:00:00.000Z',
        }),
      );

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'VEN-2',
          venue: 'Delhi Stadium',
          startsAt: '2099-08-01T18:00:00.000Z',
        }),
      );

    const response = await request(app)
      .get('/api/events/search?venue=dome')
      .set('Authorization', userAuth);

    expect(response.status).toBe(200);
    expect(response.body.map((e: { eventCode: string }) => e.eventCode)).toEqual(['VEN-1']);
  });

  it('filters by category', async () => {
    const app = createApp();
    const adminAuth = authHeaderFor('ADMIN');
    const userAuth = authHeaderFor('USER');

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'CAT-1',
          category: 'concert',
          startsAt: '2099-07-01T18:00:00.000Z',
        }),
      );

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'CAT-2',
          category: 'sports',
          startsAt: '2099-08-01T18:00:00.000Z',
        }),
      );

    const response = await request(app)
      .get('/api/events/search?category=sports')
      .set('Authorization', userAuth);

    expect(response.status).toBe(200);
    expect(response.body.map((e: { eventCode: string }) => e.eventCode)).toEqual(['CAT-2']);
  });
});
