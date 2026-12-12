import request from 'supertest';
import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../../src/app';
import { authHeaderFor } from '../helpers/auth';
import { resetDb } from '../helpers/db';
import { buildCreateEventInput } from '../helpers/factories';

describe('POST /api/events', () => {
  beforeEach(async () => {
    await resetDb();
  });

  it('returns 201 with the created event when called by ADMIN', async () => {
    const app = createApp();
    const payload = buildCreateEventInput({
      eventCode: 'CONCERT-101',
      name: 'Indie Live',
      venue: 'Pune Amphitheatre',
      category: 'concert',
      startsAt: '2027-11-01T18:30:00.000Z',
      ticketPrice: 999.5,
      seatsAvailable: 120,
    });

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', authHeaderFor('ADMIN'))
      .send(payload);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(String),
      eventCode: 'CONCERT-101',
      name: 'Indie Live',
      venue: 'Pune Amphitheatre',
      category: 'concert',
      startsAt: '2027-11-01T18:30:00.000Z',
      ticketPrice: 999.5,
      seatsAvailable: 120,
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
  });

  it('returns 403 when called by USER and 401 when anonymous', async () => {
    const app = createApp();
    const payload = buildCreateEventInput();

    const userResponse = await request(app)
      .post('/api/events')
      .set('Authorization', authHeaderFor('USER'))
      .send(payload);
    expect(userResponse.status).toBe(403);

    const anonResponse = await request(app).post('/api/events').send(payload);
    expect(anonResponse.status).toBe(401);
  });

  it('returns 409 when eventCode already exists (case-insensitive)', async () => {
    const app = createApp();
    await request(app)
      .post('/api/events')
      .set('Authorization', authHeaderFor('ADMIN'))
      .send(buildCreateEventInput({ eventCode: 'CONCERT-101' }));

    const duplicateRes = await request(app)
      .post('/api/events')
      .set('Authorization', authHeaderFor('ADMIN'))
      .send(buildCreateEventInput({ eventCode: 'concert-101', name: 'Another Event' }));

    expect(duplicateRes.status).toBe(409);
    expect(duplicateRes.body.error.code).toBe('EVENT_CODE_ALREADY_EXISTS');
  });
});
