import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';

/**
 * Express middleware that validates `req.body` against a Zod schema,
 * replacing `req.body` with the parsed & stripped result on success.
 */
export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || undefined,
        message: issue.message,
      }));
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          details,
        },
      });
      return;
    }

    req.body = parsed.data;
    next();
  };
}
