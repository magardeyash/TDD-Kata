import { z } from 'zod';
import { EVENT_CATEGORIES } from './event.schemas';

const emptyToUndefined = (value: unknown): unknown =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

export const searchEventsQuerySchema = z
  .object({
    name: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
    venue: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
    category: z.preprocess(emptyToUndefined, z.enum(EVENT_CATEGORIES).optional()),
    dateFrom: z.preprocess(
      emptyToUndefined,
      z.iso.datetime({ offset: true, message: 'dateFrom must be a valid ISO 8601 datetime' }).optional(),
    ),
    dateTo: z.preprocess(
      emptyToUndefined,
      z.iso.datetime({ offset: true, message: 'dateTo must be a valid ISO 8601 datetime' }).optional(),
    ),
    minPrice: z.preprocess(
      emptyToUndefined,
      z.coerce.number().nonnegative('minPrice cannot be negative').optional(),
    ),
    maxPrice: z.preprocess(
      emptyToUndefined,
      z.coerce.number().nonnegative('maxPrice cannot be negative').optional(),
    ),
  })
  .superRefine((data, ctx) => {
    if (data.dateFrom && data.dateTo && new Date(data.dateFrom) > new Date(data.dateTo)) {
      ctx.addIssue({
        code: 'custom',
        path: ['dateFrom'],
        message: 'dateFrom cannot be after dateTo',
      });
    }
    if (
      data.minPrice !== undefined &&
      data.maxPrice !== undefined &&
      data.minPrice > data.maxPrice
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['minPrice'],
        message: 'minPrice cannot exceed maxPrice',
      });
    }
  });

export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
