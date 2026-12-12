import { ConflictError } from '../domain/errors';
import { PasswordHasher } from '../utils/password-hasher';
import { TokenService } from '../utils/token-service';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'USER' | 'ADMIN';
  createdAt: Date;
}

interface UserStore {
  findByEmail(email: string): Promise<UserRecord | null>;
  create(input: {
    name: string;
    email: string;
    passwordHash: string;
    role?: 'USER' | 'ADMIN';
  }): Promise<UserRecord>;
}

/**
 * Application service handling user registration and authentication.
 */
export class AuthService {
  constructor(
    private readonly users: UserStore,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  /**
   * Registers a new standard USER account with a hashed password.
   */
  async register(input: RegisterInput): Promise<UserRecord> {
    const email = input.email.trim().toLowerCase();
    const existing = await this.users.findByEmail(email);
    if (existing) {
      throw new ConflictError('Email is already registered', 'EMAIL_ALREADY_EXISTS');
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    return this.users.create({
      name: input.name.trim(),
      email,
      passwordHash,
      role: 'USER',
    });
  }

  getTokenService(): TokenService {
    return this.tokenService;
  }
}
