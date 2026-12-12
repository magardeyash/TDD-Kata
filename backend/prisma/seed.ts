import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { User } from '../src/domain/user';
import { BcryptPasswordHasher } from '../src/utils/password-hasher';

export interface AdminSeedConfig {
  name: string;
  email: string;
  password: string;
}

/**
 * Idempotently provisions the admin user using the supplied configuration.
 */
export async function seedAdmin(
  prisma: PrismaClient,
  config: AdminSeedConfig,
): Promise<User> {
  const email = config.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return existing;
  }

  const hasher = new BcryptPasswordHasher();
  const passwordHash = await hasher.hash(config.password);

  return prisma.user.create({
    data: {
      name: config.name.trim(),
      email,
      passwordHash,
      role: 'ADMIN',
    },
  });
}

async function main(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    await seedAdmin(prisma, {
      name: process.env.ADMIN_NAME ?? 'System Admin',
      email: process.env.ADMIN_EMAIL ?? 'admin@eventbooking.local',
      password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!',
    });
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error('Failed to seed database:', error);
    process.exit(1);
  });
}
