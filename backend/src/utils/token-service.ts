import jwt, { SignOptions } from 'jsonwebtoken';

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
    const decoded = jwt.verify(token, this.secret) as jwt.JwtPayload;
    return {
      userId: String(decoded.userId),
      role: decoded.role as 'USER' | 'ADMIN',
    };
  }
}
