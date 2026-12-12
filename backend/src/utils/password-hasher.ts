import bcrypt from 'bcrypt';

export interface PasswordHasher {
  hash(plainPassword: string): Promise<string>;
}

const DEFAULT_SALT_ROUNDS = 10;

/**
 * Bcrypt-backed password hasher.
 */
export class BcryptPasswordHasher implements PasswordHasher {
  constructor(private readonly saltRounds: number = DEFAULT_SALT_ROUNDS) {}

  async hash(plainPassword: string): Promise<string> {
    return bcrypt.hash(plainPassword, this.saltRounds);
  }
}
