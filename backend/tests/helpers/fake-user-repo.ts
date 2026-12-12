export type UserRole = 'USER' | 'ADMIN';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: Date;
}

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role?: UserRole;
}

export class FakeUserRepository {
  private users: StoredUser[] = [];
  private nextId = 1;

  async findByEmail(email: string): Promise<StoredUser | null> {
    const normalized = email.trim().toLowerCase();
    return this.users.find((user) => user.email === normalized) ?? null;
  }

  async findById(id: string): Promise<StoredUser | null> {
    return this.users.find((user) => user.id === id) ?? null;
  }

  async create(input: CreateUserInput): Promise<StoredUser> {
    const user: StoredUser = {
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

  getAll(): StoredUser[] {
    return [...this.users];
  }
}
