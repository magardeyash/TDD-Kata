import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authenticate';
import { BookingService } from '../services/booking.service';

/**
 * HTTP controller for booking endpoints.
 */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const eventId = String(req.params.id);
      const userId = req.user!.userId;
      const tickets = (req.body as { tickets?: unknown })?.tickets as number;
      const booking = await this.bookingService.book({ userId, eventId, tickets });
      res.status(201).json(booking);
    } catch (error) {
      next(error);
    }
  };

  listMine = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = req.user!.userId;
      const bookings = await this.bookingService.listForUser(userId);
      res.status(200).json(bookings);
    } catch (error) {
      next(error);
    }
  };

  cancel = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const bookingId = String(req.params.id);
      const userId = req.user!.userId;
      const booking = await this.bookingService.cancel(bookingId, userId);
      res.status(200).json(booking);
    } catch (error) {
      next(error);
    }
  };
}
