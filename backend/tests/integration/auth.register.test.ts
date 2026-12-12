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

  it('returns 400 with field errors for invalid registration payload', async () => {
    const app = createApp();

    const response = await request(app).post('/api/auth/register').send({
      name: '',
      email: 'not-an-email',
      password: '123',
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toBeDefined();
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(response.body.error.details)).toBe(true);
    expect(response.body.error.details.length).toBeGreaterThanOrEqual(3);
  });

  it('returns 409 with clear message when email already exists', async () => {
    const app = createApp();

    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    const response = await request(app).post('/api/auth/register').send({
      name: 'Alice Two',
      email: 'ALICE@example.com',
      password: 'Password456!',
    });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: {
        code: 'EMAIL_ALREADY_EXISTS',
        message: 'Email is already registered',
        details: [],
      },
    });
  });

  it('ignores a role field in the register request body and assigns USER', async () => {
    const app = createApp();

    const response = await request(app).post('/api/auth/register').send({
      name: 'Mallory',
      email: 'mallory@example.com',
      password: 'Password123!',
      role: 'ADMIN',
    });

    expect(response.status).toBe(201);
    expect(response.body.role).toBe('USER');
  });
});
