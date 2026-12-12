import { Prisma } from '@prisma/client';
import { EventSearchFilters } from './event.repository';

/**
 * Builds a Prisma `where` filter for upcoming event searches using AND semantics.
 */
export function buildEventSearchWhere(
  filters: EventSearchFilters,
  now: Date,
): Prisma.EventWhereInput {
  const startsAt: Prisma.DateTimeFilter = { gt: now };
  if (filters.dateFrom !== undefined) {
    startsAt.gte = filters.dateFrom;
  }
  if (filters.dateTo !== undefined) {
    startsAt.lte = filters.dateTo;
  }

  const where: Prisma.EventWhereInput = { startsAt };

  if (filters.name !== undefined) {
    where.name = { contains: filters.name };
  }
  if (filters.venue !== undefined) {
    where.venue = { contains: filters.venue };
  }
  if (filters.category !== undefined) {
    where.category = filters.category;
  }
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    where.ticketPrice = {
      ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
      ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
    };
  }

  return where;
}
