import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import getAuthenticatedUser from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  AppError,
  BadRequestError,
  UnauthorizedError,
  ValidationError,
  handlePostgresError,
} from "./errors";

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

/**
 * Requires user authentication; throws UnauthorizedError if unauthenticated.
 */
export async function requireAuth() {
  const { supabase, user } = await getAuthenticatedUser();
  if (!user) {
    throw new UnauthorizedError();
  }
  const adminClient = createAdminClient();
  const adminSupabase = adminClient || supabase;
  return { supabase, user, adminSupabase };
}

/**
 * Parses and optionally validates the JSON request body against a Zod schema.
 */
export async function parseBody<T>(
  request: Request,
  schema?: ZodType<T>
): Promise<T> {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    throw new BadRequestError("Invalid JSON in request body");
  }

  if (!schema) {
    return json as T;
  }

  const result = schema.safeParse(json);
  if (!result.success) {
    const formattedErrors = result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    throw new ValidationError("Invalid request parameters", formattedErrors);
  }

  return result.data;
}

type RouteHandler<TContext = unknown> = (
  request: Request,
  context: TContext
) => Promise<unknown> | unknown;

/**
 * Higher-order function that wraps API route handlers with centralized error handling.
 */
export function apiHandler<TContext = unknown>(handler: RouteHandler<TContext>) {
  return async (request: Request, context: TContext): Promise<Response> => {
    try {
      const result = await handler(request, context);

      if (result instanceof Response) {
        return result;
      }

      return NextResponse.json(
        {
          success: true,
          data: result,
        },
        { status: 200 }
      );
    } catch (err: unknown) {
      if (err instanceof ZodError) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "VALIDATION_ERROR",
              message: "Validation failed",
              details: err.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message,
              })),
            },
          },
          { status: 400 }
        );
      }

      if (err instanceof AppError) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: err.code,
              message: err.message,
              details: err.details,
            },
          },
          { status: err.statusCode }
        );
      }

      if (
        typeof err === "object" &&
        err !== null &&
        "code" in err &&
        typeof (err as { code: unknown }).code === "string"
      ) {
        const mappedError = handlePostgresError(
          err as { code: string; message: string; details?: string; hint?: string }
        );
        return NextResponse.json(
          {
            success: false,
            error: {
              code: mappedError.code,
              message: mappedError.message,
              details: mappedError.details,
            },
          },
          { status: mappedError.statusCode }
        );
      }

      // Allow Next.js dynamic prerender signals to pass through cleanly without error logging
      const errorObj = err as any;
      if (
        errorObj?.digest === "HANGING_PROMISE_REJECTION" ||
        (typeof errorObj?.digest === "string" && errorObj.digest.includes("DYNAMIC")) ||
        (err instanceof Error && (err.message.includes("cookies()") || err.message.includes("prerendering")))
      ) {
        throw err;
      }

      const isDev = process.env.NODE_ENV !== "production";
      if (isDev) {
        console.error("[API Error]:", err instanceof Error ? err.message : err);
      }
      const errorMessage =
        err instanceof Error ? err.message : "An unexpected internal server error occurred.";

      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INTERNAL_SERVER_ERROR",
            message: isDev ? errorMessage : "An unexpected error occurred.",
            ...(isDev && err instanceof Error ? { stack: err.stack } : {}),
          },
        },
        { status: 500 }
      );
    }
  };
}
