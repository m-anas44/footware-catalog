import { RateLimitError } from "@/lib/server/errors/app-error";

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const globalForRateLimit = globalThis as unknown as {
  __loginRateLimitStore?: Map<string, RateLimitEntry>;
};

const store =
  globalForRateLimit.__loginRateLimitStore ??
  (globalForRateLimit.__loginRateLimitStore = new Map<
    string,
    RateLimitEntry
  >());

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 10;

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

export function assertLoginRateLimit(key: string): void {
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || entry.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }

  if (entry.count >= MAX_ATTEMPTS) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((entry.resetAt - now) / 1000)
    );
    throw new RateLimitError(retryAfterSeconds);
  }

  entry.count += 1;
}

export function resetLoginRateLimit(key: string): void {
  store.delete(key);
}
