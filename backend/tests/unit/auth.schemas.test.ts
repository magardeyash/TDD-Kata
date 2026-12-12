import { describe, it, expect } from 'vitest';
import { loginSchema, registerSchema } from '../../src/schemas/auth.schemas';

describe('Auth schemas', () => {
  describe('registerSchema', () => {
    it('accepts valid name, email and password', () => {
      const result = registerSchema.safeParse({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      expect(result.success).toBe(true);
    });

    it('rejects empty or missing name, invalid email, and short password', () => {
      expect(
        registerSchema.safeParse({
          name: '   ',
          email: 'alice@example.com',
          password: 'Password123!',
        }).success,
      ).toBe(false);

      expect(
        registerSchema.safeParse({
          name: 'Alice',
          email: 'not-an-email',
          password: 'Password123!',
        }).success,
      ).toBe(false);

      expect(
        registerSchema.safeParse({
          name: 'Alice',
          email: 'alice@example.com',
          password: 'short',
        }).success,
      ).toBe(false);
    });
  });

  describe('loginSchema', () => {
    it('accepts valid email and password and rejects invalid email or empty password', () => {
      expect(
        loginSchema.safeParse({
          email: 'alice@example.com',
          password: 'Password123!',
        }).success,
      ).toBe(true);

      expect(
        loginSchema.safeParse({
          email: 'bad-email',
          password: 'Password123!',
        }).success,
      ).toBe(false);

      expect(
        loginSchema.safeParse({
          email: 'alice@example.com',
          password: '',
        }).success,
      ).toBe(false);
    });
  });
});
