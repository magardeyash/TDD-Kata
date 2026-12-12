import request from 'supertest';
import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../../src/app';
import { authHeaderFor } from '../helpers/auth';
import { resetDb } from '../helpers/db';
import { buildCreateEventInput } from '../helpers/factories';

describe('PUT /api/events/:id', () => {
  beforeEach(async () => {
    await resetDb();
  });

  it('returns 401 when anonymous and 403 when called by USER', async () => {
    const app = createApp();
    const anonRes = await request(app).put('/api/events/some-id').send({ name: 'New' });
    expect(anonRes.status).toBe(401);

    const userRes = await request(app)
      .put('/api/events/some-id')
      .set('Authorization', authHeaderFor('USER'))
      .send({ name: 'New' });
    expect(userRes.status).toBe(403);
  });

  it('updates provided fields and returns 200 for ADMIN', async () => {
    const app = createApp();
    const adminAuth = authHeaderFor('ADMIN');
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(buildCreateEventInput({ eventCode: 'UPD-1', name: 'Old Name', ticketPrice: 500 }));

    const response = await request(app)
      .put(`/api/events/${created.body.id}`)
      .set('Authorization', adminAuth)
      .send({ name: 'New Name', ticketPrice: 800 });

    expect(response.status).toBe(200);
    expect(response.body.name).toBe('New Name');
    expect(response.body.ticketPrice).toBe(800);
    expect(response.body.eventCode).toBe('UPD-1');
  });

  it('returns 404 for unknown event id', async () => {
    const app = createApp();
    const response = await request(app)
      .put('/api/events/unknown-id')
      .set('Authorization', authHeaderFor('ADMIN'))
      .send({ name: 'New Name' });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('returns 409 when updating eventCode to one owned by another event', async () => {
    const app = createApp();
    const adminAuth = authHeaderFor('ADMIN');
    await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(buildCreateEventInput({ eventCode: 'FIRST-1' }));
    const second = await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(buildCreateEventInput({ eventCode: 'SECOND-2' }));

    const response = await request(app)
      .put(`/api/events/${second.body.id}`)
      .set('Authorization', adminAuth)
      .send({ eventCode: 'first-1' });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_CODE_ALREADY_EXISTS');
  });
});
