import { z } from 'zod';

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code is required'),
  name: z.string().trim().min(1, 'Event name is required'),
  venue: z.string().trim().min(1, 'Venue is required'),
  category: z.enum(EVENT_CATEGORIES),
  startsAt: z.iso.datetime({ offset: true, message: 'startsAt must be a valid ISO 8601 datetime' }),
  ticketPrice: z.number().nonnegative('Ticket price cannot be negative'),
  seatsAvailable: z
    .number()
    .int('Seats available must be an integer')
    .nonnegative('Seats available cannot be negative'),
});

export type CreateEventBody = z.infer<typeof createEventSchema>;

export const updateEventSchema = createEventSchema.omit({ seatsAvailable: true }).partial();

export type UpdateEventBody = z.infer<typeof updateEventSchema>;

export const addSeatsSchema = z.object({
  seats: z
    .number()
    .int('Seats must be an integer')
    .min(1, 'Seats must be at least 1'),
});

export type AddSeatsBody = z.infer<typeof addSeatsSchema>;
