import { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../domain/errors';
import { TokenPayload, TokenService } from '../utils/token-service';

export interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
}

/**
 * Middleware that extracts a Bearer token from the Authorization header.
 */
export function authenticate(_tokenService: TokenService) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next(new UnauthorizedError('Missing or invalid Authorization header'));
      return;
    }

    next();
  };
}
