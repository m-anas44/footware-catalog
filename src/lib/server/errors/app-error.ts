import { NextResponse } from "next/server";
import { ZodError } from "zod";
import type { ApiMetadata, ApiResponse } from "@/types/api";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(
    message: string,
    statusCode = 500,
    code = "INTERNAL_SERVER_ERROR",
    details?: unknown
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class BadRequestError extends AppError {
  constructor(message: string, code = "BAD_REQUEST", details?: unknown) {
    super(message, 400, code, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(
    message = "Authentication is required.",
    code = "UNAUTHORIZED"
  ) {
    super(message, 401, code);
  }
}

export class ForbiddenError extends AppError {
  constructor(
    message = "You do not have permission to perform this action.",
    code = "FORBIDDEN"
  ) {
    super(message, 403, code);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string, code = "RESOURCE_NOT_FOUND") {
    super(message, 404, code);
  }
}

export class ConflictError extends AppError {
  constructor(message: string, code = "CONFLICT") {
    super(message, 409, code);
  }
}

export class ValidationError extends AppError {
  constructor(
    message = "Request validation failed.",
    details?: unknown,
    code = "VALIDATION_ERROR"
  ) {
    super(message, 422, code, details);
  }
}

export class RateLimitError extends AppError {
  public readonly retryAfterSeconds: number;

  constructor(
    retryAfterSeconds: number,
    message = "Too many login attempts. Please try again later."
  ) {
    super(message, 429, "RATE_LIMIT_EXCEEDED");
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function buildMetadata(
  request: Request,
  extra?: Partial<ApiMetadata>
): ApiMetadata {
  const url = new URL(request.url);
  return {
    timestamp: new Date().toISOString(),
    path: url.pathname,
    ...extra,
  };
}

export function apiSuccess<T>(
  request: Request,
  data: T,
  message: string,
  options?: {
    status?: number;
    code?: string;
    metadata?: Partial<ApiMetadata>;
  }
) {
  const payload: ApiResponse<T> = {
    success: true,
    message,
    data,
    metadata: buildMetadata(request, options?.metadata),
    code: options?.code ?? "SUCCESS",
  };
  return NextResponse.json(payload, { status: options?.status ?? 200 });
}

export function apiError(
  request: Request,
  statusCode: number,
  message: string,
  code: string,
  headers?: HeadersInit,
  data: unknown = null
) {
  const payload: ApiResponse<unknown> = {
    success: false,
    message,
    data,
    metadata: buildMetadata(request),
    code,
  };
  return NextResponse.json(payload, { status: statusCode, headers });
}

interface MongoLikeError {
  code?: number;
  name?: string;
  keyPattern?: Record<string, unknown>;
}

export function handleApiError(request: Request, error: unknown) {
  if (error instanceof RateLimitError) {
    return apiError(
      request,
      error.statusCode,
      error.message,
      error.code,
      { "Retry-After": String(error.retryAfterSeconds) }
    );
  }

  if (error instanceof AppError) {
    return apiError(
      request,
      error.statusCode,
      error.message,
      error.code,
      undefined,
      error.details ?? null
    );
  }

  if (error instanceof ZodError) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of error.issues) {
      const pathKey = issue.path.join(".") || "root";
      if (!fieldErrors[pathKey]) {
        fieldErrors[pathKey] = issue.message;
      }
    }
    return apiError(
      request,
      422,
      error.issues[0]?.message ?? "Request validation failed.",
      "VALIDATION_ERROR",
      undefined,
      { fieldErrors }
    );
  }

  if (error instanceof SyntaxError) {
    return apiError(request, 400, "Invalid JSON request body.", "INVALID_JSON");
  }

  const mongoError = error as MongoLikeError | null;
  if (mongoError && mongoError.code === 11000) {
    const field = mongoError.keyPattern
      ? Object.keys(mongoError.keyPattern)[0]
      : "field";
    return apiError(
      request,
      409,
      `A record with this ${field} already exists.`,
      "DUPLICATE_RESOURCE"
    );
  }

  if (mongoError && mongoError.name === "ValidationError") {
    return apiError(
      request,
      422,
      "Document validation failed.",
      "VALIDATION_ERROR"
    );
  }

  if (mongoError && mongoError.name === "CastError") {
    return apiError(request, 400, "Invalid identifier format.", "INVALID_ID");
  }

  const safeMessage =
    error instanceof Error ? error.message : "Unknown server error";
  console.error(`[API_ERROR] ${new URL(request.url).pathname}:`, safeMessage);

  return apiError(
    request,
    500,
    "An unexpected internal server error occurred.",
    "INTERNAL_SERVER_ERROR"
  );
}
