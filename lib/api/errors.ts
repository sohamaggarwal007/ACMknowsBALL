import type { PostgrestError } from "@supabase/supabase-js";

/**
 * Base custom error class for application errors.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly isOperational: boolean;

  constructor(
    message: string,
    statusCode = 500,
    code = "INTERNAL_SERVER_ERROR",
    details?: unknown
  ) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

export class BadRequestError extends AppError {
  constructor(message = "Bad request", details?: unknown) {
    super(message, 400, "BAD_REQUEST", details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Unauthorized access. Please log in.") {
    super(message, 401, "UNAUTHORIZED");
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to access this resource.") {
    super(message, 403, "FORBIDDEN");
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found.") {
    super(message, 404, "NOT_FOUND");
  }
}

export class ConflictError extends AppError {
  constructor(message = "A conflict occurred with existing data.", details?: unknown) {
    super(message, 409, "CONFLICT", details);
  }
}

export class ValidationError extends AppError {
  constructor(message = "Validation failed", details?: unknown) {
    super(message, 400, "VALIDATION_ERROR", details);
  }
}

interface PostgresErrorOptions {
  uniqueConstraintMessages?: Record<string, string>;
  foreignKeyMessages?: Record<string, string>;
}

/**
 * Maps Supabase / PostgreSQL error codes into typed AppError instances.
 */
export function handlePostgresError(
  error: PostgrestError | { code?: string; message: string; details?: string; hint?: string },
  options?: PostgresErrorOptions
): AppError {
  const code = error.code;
  const message = error.message || "Database error occurred";

  // PostgreSQL 23505: Unique constraint violation
  if (code === "23505") {
    if (options?.uniqueConstraintMessages) {
      for (const [constraint, customMsg] of Object.entries(options.uniqueConstraintMessages)) {
        if (message.includes(constraint) || (error.details && error.details.includes(constraint))) {
          return new ConflictError(customMsg);
        }
      }
    }
    return new ConflictError("A record with this identifier already exists.", error.details);
  }

  // PostgreSQL 23503: Foreign key violation
  if (code === "23503") {
    if (options?.foreignKeyMessages) {
      for (const [constraint, customMsg] of Object.entries(options.foreignKeyMessages)) {
        if (message.includes(constraint) || (error.details && error.details.includes(constraint))) {
          return new BadRequestError(customMsg);
        }
      }
    }
    return new BadRequestError("Referenced record does not exist in database.", error.details);
  }

  // PostgreSQL 23514: Check constraint violation
  if (code === "23514") {
    return new BadRequestError("Value violates database validation constraint.", error.details);
  }

  // PostgREST PGRST116: The result contains 0 rows (when single() was called)
  if (code === "PGRST116") {
    return new NotFoundError("Requested record was not found.");
  }

  return new AppError(message, 500, "DATABASE_ERROR", {
    code: error.code,
    hint: error.hint,
  });
}
