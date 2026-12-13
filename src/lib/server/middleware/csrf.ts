import { ForbiddenError } from "@/lib/server/errors/app-error";

const MUTATION_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function normalizeOrigin(value: string): string | null {
  try {
    return new URL(value).origin.toLowerCase();
  } catch {
    return null;
  }
}

export function assertCsrfProtection(request: Request): void {
  const method = request.method.toUpperCase();
  if (!MUTATION_METHODS.has(method)) {
    return;
  }

  const requestedWith = request.headers.get("x-requested-with");
  if (requestedWith !== "XMLHttpRequest") {
    throw new ForbiddenError(
      "Missing or invalid security header.",
      "CSRF_HEADER_REQUIRED"
    );
  }

  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const proto =
    request.headers.get("x-forwarded-proto") ??
    (request.url.startsWith("https://") ? "https" : "http");

  const allowedOrigins = new Set<string>();
  if (host) {
    allowedOrigins.add(`${proto}://${host}`.toLowerCase());
  }
  const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configuredAppUrl) {
    const normalized = normalizeOrigin(configuredAppUrl);
    if (normalized) {
      allowedOrigins.add(normalized);
    }
  }

  const originHeader = request.headers.get("origin");
  if (originHeader) {
    const normalizedOrigin = normalizeOrigin(originHeader);
    if (!normalizedOrigin || !allowedOrigins.has(normalizedOrigin)) {
      throw new ForbiddenError(
        "Cross-origin mutation request rejected.",
        "CSRF_ORIGIN_MISMATCH"
      );
    }
    return;
  }

  const refererHeader = request.headers.get("referer");
  if (refererHeader) {
    const normalizedReferer = normalizeOrigin(refererHeader);
    if (!normalizedReferer || !allowedOrigins.has(normalizedReferer)) {
      throw new ForbiddenError(
        "Cross-origin referer rejected.",
        "CSRF_REFERER_MISMATCH"
      );
    }
  }
}
