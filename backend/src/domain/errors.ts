export interface ErrorDetail {
  field?: string;
  message: string;
}

/**
 * Base domain/application error mapped to the standard JSON API error envelope.
 */
export class AppError extends Error {
  public readonly code: string;
  public readonly status: number;
  public readonly details: ErrorDetail[];

  constructor(
    code: string,
    status: number,
    message: string,
    details: ErrorDetail[] = [],
  ) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.status = status;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends AppError {
  constructor(
    message = 'Validation failed',
    details: ErrorDetail[] = [],
    code = 'VALIDATION_ERROR',
  ) {
    super(code, 400, message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(
    message = 'Authentication required',
    code = 'UNAUTHORIZED',
  ) {
    super(code, 401, message);
  }
}

export class ForbiddenError extends AppError {
  constructor(
    message = 'You do not have permission to perform this action',
    code = 'FORBIDDEN',
  ) {
    super(code, 403, message);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found', code = 'NOT_FOUND') {
    super(code, 404, message);
  }
}

export class ConflictError extends AppError {
  constructor(
    message = 'Resource conflict',
    code = 'CONFLICT',
    details: ErrorDetail[] = [],
  ) {
    super(code, 409, message, details);
  }
}
