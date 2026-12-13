import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { createAuthRateLimiter } from '../middleware/rate-limit';
import { validateBody } from '../middleware/validate';
import { loginSchema, registerSchema } from '../schemas/auth.schemas';

/**
 * Builds the authentication router with rate limiting on login and register.
 */
export function createAuthRouter(controller: AuthController): Router {
  const router = Router();
  router.use(createAuthRateLimiter());
  router.post('/register', validateBody(registerSchema), controller.register);
  router.post('/login', validateBody(loginSchema), controller.login);
  return router;
}
