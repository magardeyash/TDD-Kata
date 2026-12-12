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

  it('filters by dateFrom only, dateTo only, and both with inclusive edges', async () => {
    const app = createApp();
    const adminAuth = authHeaderFor('ADMIN');
    const userAuth = authHeaderFor('USER');

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'DATE-1',
          startsAt: '2099-05-01T10:00:00.000Z',
        }),
      );

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'DATE-2',
          startsAt: '2099-06-01T10:00:00.000Z',
        }),
      );

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'DATE-3',
          startsAt: '2099-07-01T10:00:00.000Z',
        }),
      );

    const fromOnly = await request(app)
      .get('/api/events/search?dateFrom=2099-06-01T10:00:00.000Z')
      .set('Authorization', userAuth);
    expect(fromOnly.status).toBe(200);
    expect(fromOnly.body.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      'DATE-2',
      'DATE-3',
    ]);

    const toOnly = await request(app)
      .get('/api/events/search?dateTo=2099-06-01T10:00:00.000Z')
      .set('Authorization', userAuth);
    expect(toOnly.status).toBe(200);
    expect(toOnly.body.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      'DATE-1',
      'DATE-2',
    ]);

    const both = await request(app)
      .get(
        '/api/events/search?dateFrom=2099-06-01T10:00:00.000Z&dateTo=2099-06-01T10:00:00.000Z',
      )
      .set('Authorization', userAuth);
    expect(both.status).toBe(200);
    expect(both.body.map((e: { eventCode: string }) => e.eventCode)).toEqual(['DATE-2']);
  });

  it('filters by minPrice only, maxPrice only, and both with inclusive edges', async () => {
    const app = createApp();
    const adminAuth = authHeaderFor('ADMIN');
    const userAuth = authHeaderFor('USER');

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'PRICE-1',
          ticketPrice: 500,
          startsAt: '2099-05-01T10:00:00.000Z',
        }),
      );

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'PRICE-2',
          ticketPrice: 1000,
          startsAt: '2099-06-01T10:00:00.000Z',
        }),
      );

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'PRICE-3',
          ticketPrice: 2000,
          startsAt: '2099-07-01T10:00:00.000Z',
        }),
      );

    const minOnly = await request(app)
      .get('/api/events/search?minPrice=1000')
      .set('Authorization', userAuth);
    expect(minOnly.status).toBe(200);
    expect(minOnly.body.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      'PRICE-2',
      'PRICE-3',
    ]);

    const maxOnly = await request(app)
      .get('/api/events/search?maxPrice=1000')
      .set('Authorization', userAuth);
    expect(maxOnly.status).toBe(200);
    expect(maxOnly.body.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      'PRICE-1',
      'PRICE-2',
    ]);

    const both = await request(app)
      .get('/api/events/search?minPrice=1000&maxPrice=1000')
      .set('Authorization', userAuth);
    expect(both.status).toBe(200);
    expect(both.body.map((e: { eventCode: string }) => e.eventCode)).toEqual(['PRICE-2']);
  });

  it('combines all filters using AND semantics', async () => {
    const app = createApp();
    const adminAuth = authHeaderFor('ADMIN');
    const userAuth = authHeaderFor('USER');

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'COMB-MATCH',
          name: 'Rock Fest',
          venue: 'Mumbai Arena',
          category: 'concert',
          startsAt: '2099-07-15T18:00:00.000Z',
          ticketPrice: 1200,
        }),
      );

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'COMB-WRONG-VENUE',
          name: 'Rock Fest',
          venue: 'Delhi Stadium',
          category: 'concert',
          startsAt: '2099-07-15T18:00:00.000Z',
          ticketPrice: 1200,
        }),
      );

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'COMB-WRONG-PRICE',
          name: 'Rock Fest',
          venue: 'Mumbai Arena',
          category: 'concert',
          startsAt: '2099-07-15T18:00:00.000Z',
          ticketPrice: 3000,
        }),
      );

    const response = await request(app)
      .get(
        '/api/events/search?name=rock&venue=mumbai&category=concert&dateFrom=2099-07-01T00:00:00.000Z&dateTo=2099-07-31T23:59:59.000Z&minPrice=1000&maxPrice=1500',
      )
      .set('Authorization', userAuth);

    expect(response.status).toBe(200);
    expect(response.body.map((e: { eventCode: string }) => e.eventCode)).toEqual(['COMB-MATCH']);
  });

  it('returns 400 VALIDATION_ERROR for invalid ranges or query parameter types', async () => {
    const app = createApp();
    const userAuth = authHeaderFor('USER');

    const badDates = await request(app)
      .get('/api/events/search?dateFrom=2099-08-01T00:00:00.000Z&dateTo=2099-07-01T00:00:00.000Z')
      .set('Authorization', userAuth);
    expect(badDates.status).toBe(400);
    expect(badDates.body.error.code).toBe('VALIDATION_ERROR');

    const badPrices = await request(app)
      .get('/api/events/search?minPrice=2000&maxPrice=500')
      .set('Authorization', userAuth);
    expect(badPrices.status).toBe(400);
    expect(badPrices.body.error.code).toBe('VALIDATION_ERROR');

    const badCategory = await request(app)
      .get('/api/events/search?category=opera')
      .set('Authorization', userAuth);
    expect(badCategory.status).toBe(400);
    expect(badCategory.body.error.code).toBe('VALIDATION_ERROR');

    const badDateFormat = await request(app)
      .get('/api/events/search?dateFrom=not-a-date')
      .set('Authorization', userAuth);
    expect(badDateFormat.status).toBe(400);
    expect(badDateFormat.body.error.code).toBe('VALIDATION_ERROR');

    const badPriceFormat = await request(app)
      .get('/api/events/search?minPrice=abc')
      .set('Authorization', userAuth);
    expect(badPriceFormat.status).toBe(400);
    expect(badPriceFormat.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 200 with an empty array when no events match', async () => {
    const app = createApp();
    const adminAuth = authHeaderFor('ADMIN');
    const userAuth = authHeaderFor('USER');

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(buildCreateEventInput({ eventCode: 'ONLY-1', name: 'Jazz Evening' }));

    const response = await request(app)
      .get('/api/events/search?name=nonexistent')
      .set('Authorization', userAuth);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it('excludes past events from search results', async () => {
    const app = createApp();
    const adminAuth = authHeaderFor('ADMIN');
    const userAuth = authHeaderFor('USER');

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'PAST-EV',
          name: 'Annual Summit',
          startsAt: '2020-01-01T10:00:00.000Z',
        }),
      );

    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(
        buildCreateEventInput({
          eventCode: 'FUT-EV',
          name: 'Annual Summit',
          startsAt: '2099-07-01T10:00:00.000Z',
        }),
      );

    const response = await request(app)
      .get('/api/events/search?name=Summit&dateFrom=2019-01-01T00:00:00.000Z')
      .set('Authorization', userAuth);

    expect(response.status).toBe(200);
    expect(response.body.map((e: { eventCode: string }) => e.eventCode)).toEqual(['FUT-EV']);
  });
});
