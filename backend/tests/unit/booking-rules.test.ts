import { describe, it, expect } from 'vitest';
import { ValidationError } from '../../src/domain/errors';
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
  });
});
