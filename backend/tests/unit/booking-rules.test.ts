import { describe, it, expect } from 'vitest';
import { ConflictError, ValidationError } from '../../src/domain/errors';
import { validateTicketCount } from '../../src/domain/booking-rules';

describe('booking-rules', () => {
  describe('validateTicketCount', () => {
    it('rejects zero and negative ticket counts (R2)', () => {
      expect(() => validateTicketCount(0, 10)).toThrow(ValidationError);
      expect(() => validateTicketCount(-1, 10)).toThrow(ValidationError);
    });

    it('rejects decimal ticket counts', () => {
      expect(() => validateTicketCount(1.5, 10)).toThrow(ValidationError);
    });

    it('rejects string, null and missing ticket counts', () => {
      expect(() => validateTicketCount('2', 10)).toThrow(ValidationError);
      expect(() => validateTicketCount(null, 10)).toThrow(ValidationError);
      expect(() => validateTicketCount(undefined, 10)).toThrow(ValidationError);
    });

    it('rejects ticket count above seats available', () => {
      expect(() => validateTicketCount(4, 3)).toThrow(ConflictError);
    });

    it('accepts booking exactly the remaining seats (boundary)', () => {
      expect(() => validateTicketCount(3, 3)).not.toThrow();
    });
  });
});
