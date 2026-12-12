import { z } from 'zod';

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code is required'),
  name: z.string().trim().min(1, 'Event name is required'),
  venue: z.string().trim().min(1, 'Venue is required'),
  category: z.string().trim().min(1, 'Category is required'),
  startsAt: z.string().min(1, 'Start date is required'),
  ticketPrice: z.number().nonnegative('Ticket price cannot be negative'),
  seatsAvailable: z
    .number()
    .int('Seats available must be an integer')
    .nonnegative('Seats available cannot be negative'),
});

export type CreateEventBody = z.infer<typeof createEventSchema>;
