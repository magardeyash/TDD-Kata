import { User } from '../../src/domain/user';
import { CreateUserData, UserRepository } from '../../src/repositories/user.repository';

export class FakeUserRepository implements UserRepository {
  private users: User[] = [];
  private nextId = 1;

  async findByEmail(email: string): Promise<User | null> {
    const normalized = email.trim().toLowerCase();
    return this.users.find((user) => user.email === normalized) ?? null;
  }

  async findById(id: string): Promise<User | null> {
    return this.users.find((user) => user.id === id) ?? null;
  }

  async create(input: CreateUserData): Promise<User> {
    const user: User = {
      id: `user-${this.nextId++}`,
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      role: input.role ?? 'USER',
      createdAt: new Date('2026-06-01T10:00:00.000Z'),
    };
    this.users.push(user);
    return user;
  }

  getAll(): User[] {
    return [...this.users];
  }
}
