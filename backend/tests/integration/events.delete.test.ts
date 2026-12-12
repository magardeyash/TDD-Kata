import request from 'supertest';
import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../../src/app';
import { authHeaderFor } from '../helpers/auth';
import { resetDb } from '../helpers/db';
import { buildCreateEventInput } from '../helpers/factories';

describe('DELETE /api/events/:id', () => {
  beforeEach(async () => {
    await resetDb();
  });

  it('returns 401 when anonymous and 403 when called by USER', async () => {
    const app = createApp();
    const anonRes = await request(app).delete('/api/events/some-id');
    expect(anonRes.status).toBe(401);

    const userRes = await request(app)
      .delete('/api/events/some-id')
      .set('Authorization', authHeaderFor('USER'));
    expect(userRes.status).toBe(403);
  });

  it('deletes an event and returns 204 for ADMIN, and 404 when already deleted', async () => {
    const app = createApp();
    const adminAuth = authHeaderFor('ADMIN');
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(buildCreateEventInput({ eventCode: 'DEL-API-1' }));

    const deleteRes = await request(app)
      .delete(`/api/events/${created.body.id}`)
      .set('Authorization', adminAuth);
    expect(deleteRes.status).toBe(204);

    const secondDelete = await request(app)
      .delete(`/api/events/${created.body.id}`)
      .set('Authorization', adminAuth);
    expect(secondDelete.status).toBe(404);
    expect(secondDelete.body.error.code).toBe('EVENT_NOT_FOUND');
  });
});
