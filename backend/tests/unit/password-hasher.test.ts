import { describe, it, expect } from 'vitest';
import { BcryptPasswordHasher } from '../../src/utils/password-hasher';

describe('BcryptPasswordHasher', () => {
  it('produces a hash that differs from the plain password', async () => {
    const hasher = new BcryptPasswordHasher(4);
    const plain = 'SuperSecret123!';

    const hashed = await hasher.hash(plain);

    expect(hashed).not.toBe(plain);
    expect(hashed.length).toBeGreaterThan(20);
  });

  it('returns true when comparing matching password and false for wrong password', async () => {
    const hasher = new BcryptPasswordHasher(4);
    const plain = 'SuperSecret123!';
    const hashed = await hasher.hash(plain);

    await expect(hasher.compare(plain, hashed)).resolves.toBe(true);
    await expect(hasher.compare('WrongPassword!', hashed)).resolves.toBe(false);
  });
});
