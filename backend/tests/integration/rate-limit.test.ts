import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';

describe('Auth rate limiting', () => {
  const originalMax = process.env.AUTH_RATE_LIMIT_MAX;

  afterEach(() => {
    if (originalMax === undefined) {
      delete process.env.AUTH_RATE_LIMIT_MAX;
    } else {
      process.env.AUTH_RATE_LIMIT_MAX = originalMax;
    }
  });

  it('rate limits POST /api/auth/login and returns 429 in standard error format', async () => {
    process.env.AUTH_RATE_LIMIT_MAX = '2';
    const app = createApp();

    await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'Password123!' });
    await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'Password123!' });

    const limited = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'Password123!' });

    expect(limited.status).toBe(429);
    expect(limited.body).toEqual({
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many authentication attempts, please try again later',
        details: [],
      },
    });
  });

  it('rate limits POST /api/auth/register and returns 429 in standard error format', async () => {
    process.env.AUTH_RATE_LIMIT_MAX = '2';
    const app = createApp();

    await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'bad', password: '123' });
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'bad', password: '123' });

    const limited = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'bad', password: '123' });

    expect(limited.status).toBe(429);
    expect(limited.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
  });

  it('does not rate limit non-auth routes like GET /health', async () => {
    process.env.AUTH_RATE_LIMIT_MAX = '1';
    const app = createApp();

    const first = await request(app).get('/health');
    const second = await request(app).get('/health');

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
  });
});
