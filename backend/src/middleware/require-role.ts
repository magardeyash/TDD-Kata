import { NextFunction, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../domain/errors';
import { UserRole } from '../domain/user';
import { AuthenticatedRequest } from './authenticate';

/**
 * Middleware factory enforcing that the authenticated user has one of the allowed roles.
 */
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError('Insufficient permissions'));
      return;
    }

    next();
  };
}
