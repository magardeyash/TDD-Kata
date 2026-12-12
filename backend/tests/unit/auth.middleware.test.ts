import { NextFunction, Request, Response } from 'express';
import { describe, it, expect, vi } from 'vitest';
import { UnauthorizedError } from '../../src/domain/errors';
import { authenticate } from '../../src/middleware/authenticate';
import { JwtTokenService } from '../../src/utils/token-service';

describe('authenticate middleware', () => {
  it('calls next with UnauthorizedError when Authorization header is missing', () => {
    const tokenService = new JwtTokenService('test-secret', '1h');
    const middleware = authenticate(tokenService);

    const req = { headers: {} } as Request;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = (next as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(err).toBeInstanceOf(UnauthorizedError);
  });
});
