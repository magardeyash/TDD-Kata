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
});
