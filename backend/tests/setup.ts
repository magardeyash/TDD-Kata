import { execSync } from 'node:child_process';
import { beforeAll, afterAll } from 'vitest';
import { testPrisma } from './helpers/db';

const TEST_DATABASE_URL = 'file:./test.db';

process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-jwt-secret';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? '1h';

let schemaSynced = false;

beforeAll(async () => {
  if (!schemaSynced) {
    execSync('npx prisma migrate deploy', {
      stdio: 'ignore',
      env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    });
    schemaSynced = true;
  }
});

afterAll(async () => {
  await testPrisma.$disconnect();
});
