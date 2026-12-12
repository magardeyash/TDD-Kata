import express, { Express } from 'express';
import { healthRouter } from './routes/health.routes';

/**
 * Builds and configures the Express application without binding to a port,
 * allowing integration tests to invoke it directly via Supertest.
 */
export function createApp(): Express {
  const app = express();
  app.use(express.json());

  app.use('/health', healthRouter);

  return app;
}
