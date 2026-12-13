import { describe, it, expect, beforeEach } from 'vitest';
import { seedAdmin, seedDatabase } from '../../prisma/seed';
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

  it('seeds sample users, all event categories, a past event, and a sold-out event idempotently', async () => {
    const config = {
      name: 'System Admin',
      email: 'admin@eventbooking.local',
      password: 'AdminPassword123!',
    };
    const now = new Date('2026-06-01T00:00:00.000Z');

    await seedDatabase(testPrisma, config, now);
    await seedDatabase(testPrisma, config, now);

    const users = await testPrisma.user.findMany();
    expect(users).toHaveLength(3);

    const events = await testPrisma.event.findMany();
    expect(events).toHaveLength(6);
    expect(new Set(events.map((e) => e.category))).toEqual(
      new Set(['concert', 'conference', 'sports', 'theatre']),
    );
    expect(events.some((e) => e.startsAt < now)).toBe(true);
    expect(events.some((e) => e.seatsAvailable === 0)).toBe(true);
  });
});
