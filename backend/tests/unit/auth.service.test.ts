import { describe, it, expect } from 'vitest';
import { ConflictError, UnauthorizedError } from '../../src/domain/errors';
import { AuthService } from '../../src/services/auth.service';
import { PasswordHasher } from '../../src/utils/password-hasher';
import { TokenPayload, TokenService } from '../../src/utils/token-service';
import { FakeUserRepository } from '../helpers/fake-user-repo';

class FakePasswordHasher implements PasswordHasher {
  async hash(plainPassword: string): Promise<string> {
    return `hashed:${plainPassword}`;
  }

  async compare(plainPassword: string, hashedPassword: string): Promise<boolean> {
    return hashedPassword === `hashed:${plainPassword}`;
  }
}

class FakeTokenService implements TokenService {
  sign(payload: TokenPayload): string {
    return `token:${payload.userId}:${payload.role}`;
  }

  verify(token: string): TokenPayload {
    const [, userId, role] = token.split(':');
    return { userId, role: role as 'USER' | 'ADMIN' };
  }
}

describe('AuthService', () => {
  it('registers a user with hashed password and role USER', async () => {
    const userRepo = new FakeUserRepository();
    const service = new AuthService(
      userRepo,
      new FakePasswordHasher(),
      new FakeTokenService(),
    );

    const user = await service.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    expect(user.id).toBeDefined();
    expect(user.name).toBe('Alice');
    expect(user.email).toBe('alice@example.com');
    expect(user.role).toBe('USER');

    const stored = await userRepo.findByEmail('alice@example.com');
    expect(stored).not.toBeNull();
    expect(stored?.passwordHash).toBe('hashed:Password123!');
  });

  it('normalises email to lowercase and rejects duplicate email ignoring case', async () => {
    const userRepo = new FakeUserRepository();
    const service = new AuthService(
      userRepo,
      new FakePasswordHasher(),
      new FakeTokenService(),
    );

    const first = await service.register({
      name: 'Alice',
      email: 'Alice.Smith@Example.COM',
      password: 'Password123!',
    });
    expect(first.email).toBe('alice.smith@example.com');

    await expect(
      service.register({
        name: 'Alice Two',
        email: 'alice.smith@example.com',
        password: 'Password456!',
      }),
    ).rejects.toThrow(ConflictError);
  });

  it('never exposes passwordHash in the registration result', async () => {
    const userRepo = new FakeUserRepository();
    const service = new AuthService(
      userRepo,
      new FakePasswordHasher(),
      new FakeTokenService(),
    );

    const result = await service.register({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password123!',
    });

    expect('passwordHash' in result).toBe(false);
    expect(result).toEqual({
      id: expect.any(String),
      name: 'Bob',
      email: 'bob@example.com',
      role: 'USER',
      createdAt: expect.any(Date),
    });
  });

  it('logs in with valid credentials and returns token and public user', async () => {
    const userRepo = new FakeUserRepository();
    const service = new AuthService(
      userRepo,
      new FakePasswordHasher(),
      new FakeTokenService(),
    );

    const registered = await service.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    const result = await service.login({
      email: 'ALICE@example.com',
      password: 'Password123!',
    });

    expect(result.token).toBe(`token:${registered.id}:USER`);
    expect(result.user).toEqual(registered);
    expect('passwordHash' in result.user).toBe(false);
  });

  it('rejects wrong password and unknown email with the same generic error', async () => {
    const userRepo = new FakeUserRepository();
    const service = new AuthService(
      userRepo,
      new FakePasswordHasher(),
      new FakeTokenService(),
    );

    await service.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    let unknownEmailError: unknown;
    try {
      await service.login({ email: 'unknown@example.com', password: 'Password123!' });
    } catch (err) {
      unknownEmailError = err;
    }

    let wrongPasswordError: unknown;
    try {
      await service.login({ email: 'alice@example.com', password: 'WrongPassword!' });
    } catch (err) {
      wrongPasswordError = err;
    }

    expect(unknownEmailError).toBeInstanceOf(UnauthorizedError);
    expect(wrongPasswordError).toBeInstanceOf(UnauthorizedError);
    expect((unknownEmailError as UnauthorizedError).code).toBe(
      (wrongPasswordError as UnauthorizedError).code,
    );
    expect((unknownEmailError as UnauthorizedError).message).toBe(
      (wrongPasswordError as UnauthorizedError).message,
    );
  });
});
