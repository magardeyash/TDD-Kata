import { PrismaClient } from '@prisma/client';
import { User } from '../domain/user';
import { CreateUserData, UserRepository } from './user.repository';

/**
 * Prisma-backed UserRepository implementation.
 */
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
  }

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { id },
    });
  }

  async create(input: CreateUserData): Promise<User> {
    return this.prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: input.passwordHash,
        role: input.role ?? 'USER',
      },
    });
  }
}
