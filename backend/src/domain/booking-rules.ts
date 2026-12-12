import { ConflictError, ValidationError } from './errors';

/**
 * Domain rules for event ticket booking.
 */
export function validateTicketCount(tickets: unknown, seatsAvailable: number): void {
  if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
    throw new ValidationError('Ticket count must be an integer >= 1', [
      { field: 'tickets', message: 'Must be an integer >= 1' },
    ]);
  }
  if (tickets > seatsAvailable) {
    const message =
      seatsAvailable === 0
        ? 'Event is sold out'
        : `Only ${seatsAvailable} seats left`;
    throw new ConflictError(message, 'INSUFFICIENT_SEATS');
  }
}

export function assertEventBookable(_startsAt: Date, _now: Date): void {
  // minimal stub for RED test
}
