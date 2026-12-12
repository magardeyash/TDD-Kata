import { Router } from 'express';
import { BookingController } from '../controllers/booking.controller';
import { EventController } from '../controllers/event.controller';
import { authenticate } from '../middleware/authenticate';
import { requireRole } from '../middleware/require-role';
import { validateBody } from '../middleware/validate';
import { addSeatsSchema, createEventSchema, updateEventSchema } from '../schemas/event.schemas';
import { TokenService } from '../utils/token-service';

/**
 * Builds the event router.
 */
export function createEventRouter(
  controller: EventController,
  tokenService: TokenService,
  bookingController?: BookingController,
): Router {
  const router = Router();
  const auth = authenticate(tokenService);
  const adminOnly = requireRole('ADMIN');

  router.get('/', auth, controller.list);
  router.get('/search', auth, controller.search);
  router.post('/', auth, adminOnly, validateBody(createEventSchema), controller.create);
  router.put('/:id', auth, adminOnly, validateBody(updateEventSchema), controller.update);
  router.delete('/:id', auth, adminOnly, controller.delete);
  router.post('/:id/add-seats', auth, adminOnly, validateBody(addSeatsSchema), controller.addSeats);
  if (bookingController) {
    router.post('/:id/book', auth, bookingController.book);
  }
  return router;
}
