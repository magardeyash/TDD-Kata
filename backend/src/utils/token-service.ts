import jwt, { SignOptions } from 'jsonwebtoken';
import { UnauthorizedError } from '../domain/errors';

export interface TokenPayload {
  userId: string;
  role: 'USER' | 'ADMIN';
}

export interface TokenService {
  sign(payload: TokenPayload): string;
  verify(token: string): TokenPayload;
}

/**
 * JWT-backed token service using HS256 and configurable expiry.
 */
export class JwtTokenService implements TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string | number = '1d',
  ) {}

  sign(payload: TokenPayload): string {
    const options: SignOptions = {
      expiresIn: this.expiresIn as SignOptions['expiresIn'],
    };
    return jwt.sign({ userId: payload.userId, role: payload.role }, this.secret, options);
  }

  verify(token: string): TokenPayload {
    try {
      const decoded = jwt.verify(token, this.secret);
      if (typeof decoded === 'string' || !decoded.userId || !decoded.role) {
        throw new UnauthorizedError('Invalid authentication token');
      }
      return {
        userId: String(decoded.userId),
        role: decoded.role as 'USER' | 'ADMIN',
      };
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        throw error;
      }
      throw new UnauthorizedError('Invalid or expired authentication token');
    }
  }
}
