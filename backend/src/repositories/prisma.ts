import { PrismaClient } from '@prisma/client';

let prismaClient: PrismaClient | undefined;

/**
 * Returns a shared PrismaClient instance configured from the current environment.
 */
export function getPrismaClient(): PrismaClient {
  if (!prismaClient) {
    prismaClient = new PrismaClient();
  }
  return prismaClient;
}
