import { ConflictError } from '../domain/errors';
import { PublicUser, toPublicUser, User, UserRole } from '../domain/user';
import { PasswordHasher } from '../utils/password-hasher';
import { TokenService } from '../utils/token-service';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

interface UserStore {
  findByEmail(email: string): Promise<User | null>;
  create(input: {
    name: string;
    email: string;
    passwordHash: string;
    role?: UserRole;
  }): Promise<User>;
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
  async register(input: RegisterInput): Promise<PublicUser> {
    const email = input.email.trim().toLowerCase();
    const existing = await this.users.findByEmail(email);
    if (existing) {
      throw new ConflictError('Email is already registered', 'EMAIL_ALREADY_EXISTS');
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const created = await this.users.create({
      name: input.name.trim(),
      email,
      passwordHash,
      role: 'USER',
    });

    return toPublicUser(created);
  }

  getTokenService(): TokenService {
    return this.tokenService;
  }
}
