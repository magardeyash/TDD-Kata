import { NextFunction, Request, Response } from 'express';
import { ValidationError } from '../domain/errors';
import { AddSeatsBody, CreateEventBody, UpdateEventBody } from '../schemas/event.schemas';
import { searchEventsQuerySchema } from '../schemas/search.schemas';
import { EventService } from '../services/event.service';

function parseOptionalInt(value: unknown, name: string, min: number): number | undefined {
  if (value === undefined) {
    return undefined;
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < min) {
    throw new ValidationError(`${name} must be an integer >= ${min}`, [
      { field: name, message: `Must be an integer >= ${min}` },
    ]);
  }
  return parsed;
}

/**
 * HTTP controller for event management endpoints.
 */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = req.body as CreateEventBody;
      const event = await this.eventService.create(body);
      res.status(201).json(event);
    } catch (error) {
      next(error);
    }
  };

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const limit = parseOptionalInt(req.query.limit, 'limit', 1);
      const offset = parseOptionalInt(req.query.offset, 'offset', 0);
      const events = await this.eventService.listUpcoming({ limit, offset });
      res.status(200).json(events);
    } catch (error) {
      next(error);
    }
  };

  search = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = searchEventsQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        const details = parsed.error.issues.map((issue) => ({
          field: issue.path.join('.') || undefined,
          message: issue.message,
        }));
        throw new ValidationError('Invalid search parameters', details);
      }

      const { name, venue, category, dateFrom, dateTo, minPrice, maxPrice } = parsed.data;
      const events = await this.eventService.search({
        name,
        venue,
        category,
        dateFrom: dateFrom ? new Date(dateFrom) : undefined,
        dateTo: dateTo ? new Date(dateTo) : undefined,
        minPrice,
        maxPrice,
      });
      res.status(200).json(events);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = String(req.params.id);
      const body = req.body as UpdateEventBody;
      const event = await this.eventService.update(id, body);
      res.status(200).json(event);
    } catch (error) {
      next(error);
    }
  };

  delete = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = String(req.params.id);
      await this.eventService.delete(id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };

  addSeats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = String(req.params.id);
      const body = req.body as AddSeatsBody;
      const event = await this.eventService.addSeats(id, body.seats);
      res.status(200).json(event);
    } catch (error) {
      next(error);
    }
  };
}
