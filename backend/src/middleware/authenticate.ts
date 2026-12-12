import { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../domain/errors';
import { TokenPayload, TokenService } from '../utils/token-service';

export interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
}

/**
 * Middleware that extracts and verifies a Bearer JWT, attaching `req.user` on success.
 */
export function authenticate(tokenService: TokenService) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next(new UnauthorizedError('Missing or invalid Authorization header'));
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      next(new UnauthorizedError('Missing authentication token'));
      return;
    }

    try {
      req.user = tokenService.verify(token);
      next();
    } catch (error) {
      next(error);
    }
  };
}
