import { ConflictError, UnauthorizedError } from '../domain/errors';
import { PublicUser, toPublicUser } from '../domain/user';
import { UserRepository } from '../repositories/user.repository';
import { PasswordHasher } from '../utils/password-hasher';
import { TokenService } from '../utils/token-service';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResult {
  token: string;
  user: PublicUser;
}

const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';
const INVALID_CREDENTIALS_CODE = 'INVALID_CREDENTIALS';

/**
 * Application service handling user registration and authentication.
 */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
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

  /**
   * Authenticates a user by email and password and issues a signed JWT.
   */
  async login(input: LoginInput): Promise<LoginResult> {
    const email = input.email.trim().toLowerCase();
    const user = await this.users.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE, INVALID_CREDENTIALS_CODE);
    }

    const passwordMatches = await this.passwordHasher.compare(input.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE, INVALID_CREDENTIALS_CODE);
    }

    const token = this.tokenService.sign({ userId: user.id, role: user.role });
    return {
      token,
      user: toPublicUser(user),
    };
  }
}
