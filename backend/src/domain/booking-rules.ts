import { ValidationError } from './errors';

/**
 * Domain rules for event ticket booking.
 */
export function validateTicketCount(tickets: unknown, _seatsAvailable: number): void {
  if (typeof tickets === 'number' && tickets < 1) {
    throw new ValidationError('Ticket count must be at least 1', [
      { field: 'tickets', message: 'Must be at least 1' },
    ]);
  }
}
