import { Prisma, PrismaClient } from '@prisma/client';

/**
 * Abstraction for running atomic database transactions.
 */
export interface TransactionRunner {
  run<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T>;
}

function isTransientLockError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (
      error.code === 'P1008' ||
      error.code === 'P2028' ||
      error.code === 'P2034' ||
      error.code === 'P2010'
    ) {
      return true;
    }
  }
  if (!(error instanceof Error)) {
    return false;
  }
  const message = error.message.toLowerCase();
  return (
    message.includes('database is locked') ||
    message.includes('sqlite_busy') ||
    message.includes('busy') ||
    message.includes('timed out') ||
    message.includes('transaction')
  );
}

async function runWithLockRetry<T>(fn: () => Promise<T>, maxAttempts = 30): Promise<T> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (!isTransientLockError(error) || attempt === maxAttempts) {
        throw error;
      }
      const delayMs = 20 + attempt * 5 + Math.floor(Math.random() * 30);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw new Error('Unreachable');
}

/**
 * Prisma-backed TransactionRunner that serializes SQLite write transactions
 * and retries transient lock errors.
 */
export class PrismaTransactionRunner implements TransactionRunner {
  private writeQueue: Promise<unknown> = Promise.resolve();

  constructor(private readonly prisma: PrismaClient) {}

  async run<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return this.enqueueWrite(() =>
      runWithLockRetry(() =>
        this.prisma.$transaction(fn, {
          maxWait: 15000,
          timeout: 15000,
        }),
      ),
    );
  }

  private enqueueWrite<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.writeQueue.then(fn, fn);
    this.writeQueue = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }
}
