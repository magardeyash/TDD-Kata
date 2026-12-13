import { rateLimit, RateLimitRequestHandler } from 'express-rate-limit';

const DEFAULT_WINDOW_MS = 15 * 60 * 1000;
const DEFAULT_MAX_ATTEMPTS = 50;

/**
 * Creates a per-app rate limiter for authentication endpoints (login and register).
 * Instantiating inside router creation keeps each Express app's store isolated.
 */
export function createAuthRateLimiter(): RateLimitRequestHandler {
  const windowMs = parsePositiveInt(
    process.env.AUTH_RATE_LIMIT_WINDOW_MS,
    DEFAULT_WINDOW_MS,
  );
  const max = parsePositiveInt(
    process.env.AUTH_RATE_LIMIT_MAX,
    DEFAULT_MAX_ATTEMPTS,
  );

  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many authentication attempts, please try again later',
          details: [],
        },
      });
    },
  });
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) {
    return fallback;
  }
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}
