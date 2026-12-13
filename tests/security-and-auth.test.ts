import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "../src/lib/auth/password";
import {
  ACCESS_TOKEN_TTL_SECONDS,
  signAdminAccessToken,
  verifyAdminAccessToken,
} from "../src/lib/auth/token";
import { ForbiddenError, RateLimitError, UnauthorizedError } from "../src/lib/server/errors/app-error";
import { assertCsrfProtection } from "../src/lib/server/middleware/csrf";
import {
  assertLoginRateLimit,
  resetLoginRateLimit,
} from "../src/lib/server/middleware/rate-limit";

describe("Argon2id Password Hashing", () => {
  it("hashes with argon2id and verifies valid vs invalid passwords", async () => {
    const hash = await hashPassword("StrongPass123!");
    assert.ok(hash.startsWith("$argon2id$"));
    assert.equal(await verifyPassword(hash, "StrongPass123!"), true);
    assert.equal(await verifyPassword(hash, "WrongPass"), false);
    assert.equal(await verifyPassword("corrupted-hash", "StrongPass123!"), false);
  });
});

describe("JOSE Access Token (1-day TTL)", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.JWT_SECRET = "test-jwt-secret-key-at-least-32-characters-long";
    process.env.JWT_ISSUER = "a-collection-test";
    process.env.JWT_AUDIENCE = "a-collection-admin-test";
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("uses 1-day (86400s) token lifetime", () => {
    assert.equal(ACCESS_TOKEN_TTL_SECONDS, 24 * 60 * 60);
  });

  it("signs and verifies valid admin token", async () => {
    const token = await signAdminAccessToken({
      sub: "adm_0123456789abcdef01234567",
      role: "admin",
    });
    const claims = await verifyAdminAccessToken(token);
    assert.equal(claims.sub, "adm_0123456789abcdef01234567");
    assert.equal(claims.role, "admin");
  });

  it("rejects tampered, wrong-issuer, and empty tokens", async () => {
    const token = await signAdminAccessToken({
      sub: "adm_0123456789abcdef01234567",
      role: "admin",
    });

    await assert.rejects(
      () => verifyAdminAccessToken(token + "tamper"),
      (err: unknown) => err instanceof UnauthorizedError
    );

    await assert.rejects(
      () => verifyAdminAccessToken(""),
      (err: unknown) => err instanceof UnauthorizedError
    );

    process.env.JWT_ISSUER = "different-issuer";
    await assert.rejects(
      () => verifyAdminAccessToken(token),
      (err: unknown) => err instanceof UnauthorizedError
    );
  });
});

describe("CSRF Protection", () => {
  it("allows GET without custom header", () => {
    const req = new Request("http://localhost:3000/api/public/products", {
      method: "GET",
    });
    assert.doesNotThrow(() => assertCsrfProtection(req));
  });

  it("rejects POST/PATCH/DELETE without X-Requested-With header", () => {
    const req = new Request("http://localhost:3000/api/admin/products", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "http://localhost:3000" },
    });
    assert.throws(
      () => assertCsrfProtection(req),
      (err: unknown) =>
        err instanceof ForbiddenError && err.code === "CSRF_HEADER_REQUIRED"
    );
  });

  it("rejects cross-origin Origin and Referer on mutations", () => {
    const badOriginReq = new Request("http://localhost:3000/api/admin/products", {
      method: "DELETE",
      headers: {
        host: "localhost:3000",
        origin: "https://evil.example.com",
        "x-requested-with": "XMLHttpRequest",
      },
    });
    assert.throws(
      () => assertCsrfProtection(badOriginReq),
      (err: unknown) =>
        err instanceof ForbiddenError && err.code === "CSRF_ORIGIN_MISMATCH"
    );

    const badRefererReq = new Request("http://localhost:3000/api/admin/products", {
      method: "PATCH",
      headers: {
        host: "localhost:3000",
        referer: "https://evil.example.com/attack",
        "x-requested-with": "XMLHttpRequest",
      },
    });
    assert.throws(
      () => assertCsrfProtection(badRefererReq),
      (err: unknown) =>
        err instanceof ForbiddenError && err.code === "CSRF_REFERER_MISMATCH"
    );
  });

  it("allows same-origin mutations with X-Requested-With", () => {
    const req = new Request("http://localhost:3000/api/admin/products", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "http://localhost:3000",
        "x-requested-with": "XMLHttpRequest",
      },
    });
    assert.doesNotThrow(() => assertCsrfProtection(req));
  });
});

describe("Login Rate Limiter", () => {
  it("allows 10 attempts, blocks the 11th with 429, and resets cleanly", () => {
    const key = `test-ip-${Date.now()}`;
    resetLoginRateLimit(key);

    for (let i = 0; i < 10; i++) {
      assert.doesNotThrow(() => assertLoginRateLimit(key));
    }

    assert.throws(
      () => assertLoginRateLimit(key),
      (err: unknown) =>
        err instanceof RateLimitError &&
        err.statusCode === 429 &&
        err.retryAfterSeconds > 0
    );

    resetLoginRateLimit(key);
    assert.doesNotThrow(() => assertLoginRateLimit(key));
    resetLoginRateLimit(key);
  });
});
