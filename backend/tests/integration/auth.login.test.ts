import request from 'supertest';
import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../../src/app';
import { resetDb } from '../helpers/db';

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await resetDb();
  });

  it('returns 200 with token and user for valid credentials', async () => {
    const app = createApp();

    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    const response = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'Password123!',
    });

    expect(response.status).toBe(200);
    expect(typeof response.body.token).toBe('string');
    expect(response.body.user).toEqual({
      id: expect.any(String),
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
      createdAt: expect.any(String),
    });
    expect('passwordHash' in response.body.user).toBe(false);
  });

  it('returns 401 for wrong password and unknown email with the same error', async () => {
    const app = createApp();

    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    const wrongPasswordRes = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'WrongPassword!',
    });

    const unknownEmailRes = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'Password123!',
    });

    expect(wrongPasswordRes.status).toBe(401);
    expect(unknownEmailRes.status).toBe(401);
    expect(wrongPasswordRes.body).toEqual(unknownEmailRes.body);
    expect(wrongPasswordRes.body.error.code).toBe('INVALID_CREDENTIALS');
  });
});
