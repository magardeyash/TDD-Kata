import 'dotenv/config';
import { EventCategory, PrismaClient } from '@prisma/client';
import { User } from '../src/domain/user';
import { BcryptPasswordHasher } from '../src/utils/password-hasher';

export interface AdminSeedConfig {
  name: string;
  email: string;
  password: string;
}

interface SampleUserSeed {
  name: string;
  email: string;
  password: string;
}

interface SampleEventSeed {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  daysFromNow: number;
  ticketPrice: number;
  seatsAvailable: number;
}

const SAMPLE_USERS: SampleUserSeed[] = [
  {
    name: 'Alice Sharma',
    email: 'alice@eventbooking.local',
    password: 'UserPassword123!',
  },
  {
    name: 'Bob Verma',
    email: 'bob@eventbooking.local',
    password: 'UserPassword123!',
  },
];

const SAMPLE_EVENTS: SampleEventSeed[] = [
  {
    eventCode: 'CONCERT-INDIE-01',
    name: 'Indie Echoes Live',
    venue: 'Pune Amphitheatre',
    category: 'concert',
    daysFromNow: 14,
    ticketPrice: 999,
    seatsAvailable: 120,
  },
  {
    eventCode: 'CONF-DEV-01',
    name: 'TypeScript & Craft Summit',
    venue: 'Bengaluru Convention Centre',
    category: 'conference',
    daysFromNow: 21,
    ticketPrice: 2499.5,
    seatsAvailable: 200,
  },
  {
    eventCode: 'SPORTS-DERBY-01',
    name: 'City Premier Cup Final',
    venue: 'Mumbai Arena',
    category: 'sports',
    daysFromNow: 30,
    ticketPrice: 1500,
    seatsAvailable: 75,
  },
  {
    eventCode: 'THEATRE-CLASSIC-01',
    name: 'Midnight Stage Play',
    venue: 'Delhi National Theatre',
    category: 'theatre',
    daysFromNow: 10,
    ticketPrice: 750,
    seatsAvailable: 50,
  },
  {
    eventCode: 'CONCERT-SOLDOUT-01',
    name: 'Acoustic Nights (Sold Out)',
    venue: 'Hyderabad Courtyard',
    category: 'concert',
    daysFromNow: 7,
    ticketPrice: 1200,
    seatsAvailable: 0,
  },
  {
    eventCode: 'CONF-PAST-01',
    name: 'Spring Architecture Forum',
    venue: 'Chennai Tech Park',
    category: 'conference',
    daysFromNow: -14,
    ticketPrice: 1800,
    seatsAvailable: 40,
  },
];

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

/**
 * Idempotently provisions sample standard USER accounts for local demo use.
 */
export async function seedSampleUsers(prisma: PrismaClient): Promise<void> {
  const hasher = new BcryptPasswordHasher();

  for (const sample of SAMPLE_USERS) {
    const email = sample.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      continue;
    }

    const passwordHash = await hasher.hash(sample.password);
    await prisma.user.create({
      data: {
        name: sample.name,
        email,
        passwordHash,
        role: 'USER',
      },
    });
  }
}

/**
 * Idempotently provisions sample events across all categories, including a past event and a sold-out event.
 */
export async function seedSampleEvents(
  prisma: PrismaClient,
  now: Date = new Date(),
): Promise<void> {
  const msPerDay = 24 * 60 * 60 * 1000;

  for (const sample of SAMPLE_EVENTS) {
    const existing = await prisma.event.findUnique({
      where: { eventCode: sample.eventCode },
    });
    if (existing) {
      continue;
    }

    await prisma.event.create({
      data: {
        eventCode: sample.eventCode,
        name: sample.name,
        venue: sample.venue,
        category: sample.category,
        startsAt: new Date(now.getTime() + sample.daysFromNow * msPerDay),
        ticketPrice: sample.ticketPrice,
        seatsAvailable: sample.seatsAvailable,
      },
    });
  }
}

/**
 * Runs the full idempotent database seed (admin, sample users, and sample events).
 */
export async function seedDatabase(
  prisma: PrismaClient,
  adminConfig: AdminSeedConfig,
  now: Date = new Date(),
): Promise<void> {
  await seedAdmin(prisma, adminConfig);
  await seedSampleUsers(prisma);
  await seedSampleEvents(prisma, now);
}

async function main(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    await seedDatabase(prisma, {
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
