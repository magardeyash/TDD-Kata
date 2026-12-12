import { ValidationError } from './errors';

/**
 * Domain rules for event ticket booking.
 */
export function validateTicketCount(tickets: unknown, _seatsAvailable: number): void {
  if (typeof tickets === 'number' && (!Number.isInteger(tickets) || tickets < 1)) {
    throw new ValidationError('Ticket count must be an integer >= 1', [
      { field: 'tickets', message: 'Must be an integer >= 1' },
    ]);
  }
}
