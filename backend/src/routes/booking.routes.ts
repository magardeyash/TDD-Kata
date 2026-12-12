import { Router } from 'express';
import { BookingController } from '../controllers/booking.controller';
import { authenticate } from '../middleware/authenticate';
import { TokenService } from '../utils/token-service';

/**
 * Builds the booking router mounted at /api/bookings.
 */
export function createBookingRouter(
  controller: BookingController,
  tokenService: TokenService,
): Router {
  const router = Router();
  const auth = authenticate(tokenService);

  router.get('/me', auth, controller.listMine);
  router.post('/:id/cancel', auth, controller.cancel);
  return router;
}
