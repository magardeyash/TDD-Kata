import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';

/**
 * Builds the authentication router.
 */
export function createAuthRouter(controller: AuthController): Router {
  const router = Router();
  router.post('/register', controller.register);
  return router;
}
