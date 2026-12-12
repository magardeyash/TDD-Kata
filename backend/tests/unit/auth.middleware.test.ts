import { NextFunction, Response } from 'express';
import jwt from 'jsonwebtoken';
import { describe, it, expect, vi } from 'vitest';
import { UnauthorizedError } from '../../src/domain/errors';
import { AuthenticatedRequest, authenticate } from '../../src/middleware/authenticate';
import { JwtTokenService } from '../../src/utils/token-service';

describe('authenticate middleware', () => {
  const tokenService = new JwtTokenService('test-secret', '1h');

  it('calls next with UnauthorizedError when Authorization header is missing', () => {
    const middleware = authenticate(tokenService);

    const req = { headers: {} } as AuthenticatedRequest;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = (next as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(err).toBeInstanceOf(UnauthorizedError);
  });

  it('calls next with UnauthorizedError for malformed, expired, and tampered tokens', () => {
    const middleware = authenticate(tokenService);
    const res = {} as Response;

    const validToken = tokenService.sign({ userId: 'u-1', role: 'USER' });
    const expiredToken = jwt.sign({ userId: 'u-1', role: 'USER' }, 'test-secret', {
      expiresIn: -10,
    });
    const tamperedToken = `${validToken.slice(0, -4)}xxxx`;

    for (const authHeader of [
      'Basic abc123',
      'Bearer ',
      'Bearer not-a-jwt',
      `Bearer ${expiredToken}`,
      `Bearer ${tamperedToken}`,
    ]) {
      const req = { headers: { authorization: authHeader } } as AuthenticatedRequest;
      const next = vi.fn() as unknown as NextFunction;

      middleware(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      const err = (next as ReturnType<typeof vi.fn>).mock.calls[0][0];
      expect(err).toBeInstanceOf(UnauthorizedError);
    }
  });

  it('attaches req.user and calls next without error for a valid token', () => {
    const middleware = authenticate(tokenService);
    const token = tokenService.sign({ userId: 'user-42', role: 'ADMIN' });
    const req = { headers: { authorization: `Bearer ${token}` } } as AuthenticatedRequest;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    middleware(req, res, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.user).toEqual({ userId: 'user-42', role: 'ADMIN' });
  });
});
