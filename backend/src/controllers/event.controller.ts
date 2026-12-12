import { NextFunction, Request, Response } from 'express';
import { CreateEventBody } from '../schemas/event.schemas';
import { EventService } from '../services/event.service';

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
}
