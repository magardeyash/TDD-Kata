import { Router } from 'express';
import { EventController } from '../controllers/event.controller';
import { validateBody } from '../middleware/validate';
import { createEventSchema } from '../schemas/event.schemas';

/**
 * Builds the event router.
 */
export function createEventRouter(controller: EventController): Router {
  const router = Router();
  router.post('/', validateBody(createEventSchema), controller.create);
  return router;
}
