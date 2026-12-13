import { describe, it, expect } from 'vitest';
import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../../src/domain/errors';
import { JwtTokenService } from '../../src/utils/token-service';

describe('JwtTokenService', () => {
  it('signs and verifies a token returning user id and role', () => {
    const tokenService = new JwtTokenService('test-secret-key', '1h');

    const token = tokenService.sign({ userId: 'user-123', role: 'USER' });
    const payload = tokenService.verify(token);

    expect(typeof token).toBe('string');
    expect(payload).toEqual({ userId: 'user-123', role: 'USER' });
  });

  it('throws UnauthorizedError for a tampered token', () => {
    const tokenService = new JwtTokenService('test-secret-key', '1h');
    const token = tokenService.sign({ userId: 'user-123', role: 'USER' });
    const tampered = `${token.slice(0, -4)}xxxx`;

    expect(() => tokenService.verify(tampered)).toThrow(UnauthorizedError);
  });

  it('throws UnauthorizedError for an expired token', () => {
    const tokenService = new JwtTokenService('test-secret-key', '1h');
    const expired = jwt.sign({ userId: 'user-123', role: 'USER' }, 'test-secret-key', {
      expiresIn: -10,
    });

    expect(() => tokenService.verify(expired)).toThrow(UnauthorizedError);
  });

  it('throws UnauthorizedError when token payload lacks userId or role', () => {
    const tokenService = new JwtTokenService('test-secret-key', '1h');
    const missingRole = jwt.sign({ userId: 'user-123' }, 'test-secret-key');
    const stringPayload = jwt.sign('plain-string', 'test-secret-key');

    expect(() => tokenService.verify(missingRole)).toThrow('Invalid authentication token');
    expect(() => tokenService.verify(stringPayload)).toThrow('Invalid authentication token');
  });
});
