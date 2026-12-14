import cors from 'cors';
import express, { Express } from 'express';
import helmet from 'helmet';
import { AuthController } from './controllers/auth.controller';
import { BookingController } from './controllers/booking.controller';
import { EventController } from './controllers/event.controller';
import { errorHandler } from './middleware/error-handler';
import { getPrismaClient } from './repositories/prisma';
import { PrismaBookingRepository } from './repositories/prisma-booking.repository';
import { PrismaEventRepository } from './repositories/prisma-event.repository';
import { PrismaUserRepository } from './repositories/prisma-user.repository';
import { createAuthRouter } from './routes/auth.routes';
import { createBookingRouter } from './routes/booking.routes';
import { createEventRouter } from './routes/event.routes';
import { healthRouter } from './routes/health.routes';
import { AuthService } from './services/auth.service';
import { BookingService } from './services/booking.service';
import { EventService } from './services/event.service';
import { BcryptPasswordHasher } from './utils/password-hasher';
import { JwtTokenService } from './utils/token-service';

/**
 * Builds and configures the Express application without binding to a port,
 * allowing integration tests to invoke it directly via Supertest.
 */
export function createApp(): Express {
  const app = express();
  const rawCorsOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
  const corsOrigins = rawCorsOrigin
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  app.use(helmet());
  app.use(
    cors({
      origin: corsOrigins.includes('*') ? true : corsOrigins,
      credentials: true,
    }),
  );
  app.use(express.json());

  const prisma = getPrismaClient();
  const userRepo = new PrismaUserRepository(prisma);
  const eventRepo = new PrismaEventRepository(prisma);
  const passwordHasher = new BcryptPasswordHasher();
  const tokenService = new JwtTokenService(
    process.env.JWT_SECRET ?? 'dev-jwt-secret',
    process.env.JWT_EXPIRES_IN ?? '1d',
  );
  const authService = new AuthService(userRepo, passwordHasher, tokenService);
  const authController = new AuthController(authService);

  const eventService = new EventService(eventRepo);
  const eventController = new EventController(eventService);

  const bookingRepo = new PrismaBookingRepository(prisma);
  const bookingService = new BookingService(bookingRepo, eventRepo);
  const bookingController = new BookingController(bookingService);

  app.use('/health', healthRouter);
  app.use('/api/auth', createAuthRouter(authController));
  app.use('/api/events', createEventRouter(eventController, tokenService, bookingController));
  app.use('/api/bookings', createBookingRouter(bookingController, tokenService));

  app.use(errorHandler);

  return app;
}
