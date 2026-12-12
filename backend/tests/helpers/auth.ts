import { UserRole } from '../../src/domain/user';
import { JwtTokenService } from '../../src/utils/token-service';

const testTokenService = new JwtTokenService(
  process.env.JWT_SECRET ?? 'dev-jwt-secret',
  process.env.JWT_EXPIRES_IN ?? '1d',
);

export function authHeaderFor(role: UserRole, userId = 'test-user-1'): string {
  const token = testTokenService.sign({ userId, role });
  return `Bearer ${token}`;
}
