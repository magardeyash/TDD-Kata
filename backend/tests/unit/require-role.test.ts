import { NextFunction, Response } from 'express';
import { describe, it, expect, vi } from 'vitest';
import { ForbiddenError, UnauthorizedError } from '../../src/domain/errors';
import { AuthenticatedRequest } from '../../src/middleware/authenticate';
import { requireRole } from '../../src/middleware/require-role';

describe('requireRole middleware', () => {
  it('calls next with ForbiddenError when user role is USER on an ADMIN route', () => {
    const middleware = requireRole('ADMIN');
    const req = { user: { userId: 'u-1', role: 'USER' } } as AuthenticatedRequest;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = (next as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(err).toBeInstanceOf(ForbiddenError);
  });

  it('calls next with UnauthorizedError when req.user is not set', () => {
    const middleware = requireRole('ADMIN');
    const req = {} as AuthenticatedRequest;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = (next as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(err).toBeInstanceOf(UnauthorizedError);
  });

  it('calls next without error when user has the required ADMIN role', () => {
    const middleware = requireRole('ADMIN');
    const req = { user: { userId: 'admin-1', role: 'ADMIN' } } as AuthenticatedRequest;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    middleware(req, res, next);

    expect(next).toHaveBeenCalledWith();
  });
});
