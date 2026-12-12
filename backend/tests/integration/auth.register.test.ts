import request from 'supertest';
import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../../src/app';
import { resetDb } from '../helpers/db';

describe('POST /api/auth/register', () => {
  beforeEach(async () => {
    await resetDb();
  });

  it('returns 201 with the created user and never exposes passwordHash', async () => {
    const app = createApp();

    const response = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(String),
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
      createdAt: expect.any(String),
    });
    expect('passwordHash' in response.body).toBe(false);
  });
});
