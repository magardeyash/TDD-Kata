import { describe, it, expect } from 'vitest';
import { JwtTokenService } from '../../src/utils/token-service';

describe('JwtTokenService', () => {
  it('signs and verifies a token returning user id and role', () => {
    const tokenService = new JwtTokenService('test-secret-key', '1h');

    const token = tokenService.sign({ userId: 'user-123', role: 'USER' });
    const payload = tokenService.verify(token);

    expect(typeof token).toBe('string');
    expect(payload).toEqual({ userId: 'user-123', role: 'USER' });
  });
});
