import { describe, it, expect, beforeEach } from 'vitest';
import { seedAdmin } from '../../prisma/seed';
import { BcryptPasswordHasher } from '../../src/utils/password-hasher';
import { resetDb, testPrisma } from '../helpers/db';

describe('Admin seed', () => {
  beforeEach(async () => {
    await resetDb();
  });

  it('creates an ADMIN user from config and is idempotent on repeated runs', async () => {
    const config = {
      name: 'System Admin',
      email: 'Admin@EventBooking.Local',
      password: 'AdminPassword123!',
    };

    const first = await seedAdmin(testPrisma, config);
    const second = await seedAdmin(testPrisma, config);

    expect(first.email).toBe('admin@eventbooking.local');
    expect(first.role).toBe('ADMIN');
    expect(second.id).toBe(first.id);

    const hasher = new BcryptPasswordHasher();
    await expect(hasher.compare(config.password, first.passwordHash)).resolves.toBe(true);

    const count = await testPrisma.user.count({
      where: { email: 'admin@eventbooking.local' },
    });
    expect(count).toBe(1);
  });
});
