import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { errorHandler } from '../../src/middleware/error-handler';

describe('errorHandler', () => {
  function createTestApp() {
    const app = express();
    app.get('/boom', () => {
      throw new Error('secret-database-password-leaked');
    });
    app.get('/non-error', (_req, _res, next) => {
      next('unexpected string failure');
    });
    app.use(errorHandler);
    return app;
  }

  it('returns 500 with standard INTERNAL_ERROR envelope and hides stack trace', async () => {
    const app = createTestApp();

    const response = await request(app).get('/boom');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred',
        details: [],
      },
    });
    expect(response.text).not.toContain('secret-database-password-leaked');
    expect(response.text).not.toContain('error-handler.test.ts');
  });

  it('returns 500 for non-Error thrown values without leaking details', async () => {
    const app = createTestApp();

    const response = await request(app).get('/non-error');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred',
        details: [],
      },
    });
    expect(response.text).not.toContain('unexpected string failure');
  });
});
