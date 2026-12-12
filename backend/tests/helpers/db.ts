import { PrismaClient } from '@prisma/client';

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'file:./test.db';

export const testPrisma = new PrismaClient({
  datasources: {
    db: {
      url: TEST_DATABASE_URL,
    },
  },
});

/**
 * Deletes all rows in foreign-key-safe order so every test starts with a clean database.
 */
export async function resetDb(): Promise<void> {
  await testPrisma.booking.deleteMany();
  await testPrisma.event.deleteMany();
  await testPrisma.user.deleteMany();
}
