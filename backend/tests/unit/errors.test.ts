import { describe, it, expect } from 'vitest';
import { AppError } from '../../src/domain/errors';

describe('AppError', () => {
  it('exposes code, status, message, and default details', () => {
    const error = new AppError('INSUFFICIENT_SEATS', 409, 'Only 3 seats left');

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(AppError);
    expect(error.code).toBe('INSUFFICIENT_SEATS');
    expect(error.status).toBe(409);
    expect(error.message).toBe('Only 3 seats left');
    expect(error.details).toEqual([]);
  });

  it('accepts optional structured details', () => {
    const details = [{ field: 'tickets', message: 'Must be at least 1' }];
    const error = new AppError('VALIDATION_ERROR', 400, 'Invalid input', details);

    expect(error.details).toEqual(details);
  });
});
