import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { formatCurrency, resolveColorHex } from "../src/lib/colors";
import { buildCategoryMediaFolder } from "../src/lib/cloudinary";
import {
  AppError,
  BadRequestError,
  ConflictError,
  NotFoundError,
  RateLimitError,
  apiError,
  apiSuccess,
  handleApiError,
} from "../src/lib/server/errors/app-error";
import { generatePublicId } from "../src/lib/server/utils/id";
import { parseJsonBody } from "../src/lib/server/utils/request";
import { slugify } from "../src/lib/utils";

describe("Helpers & Utilities", () => {
  it("slugifies names cleanly", () => {
    assert.equal(slugify("  Classic Leather Loafer!  "), "classic-leather-loafer");
    assert.equal(slugify("Loafers & Dress"), "loafers-dress");
  });

  it("resolves simple color names to hexes and formats currency", () => {
    assert.equal(resolveColorHex("Black"), "#18181B");
    assert.equal(resolveColorHex("peach"), "#F4B89A");
    assert.equal(resolveColorHex("CustomColor"), "#A1A1AA");
    assert.equal(resolveColorHex("Black", "#123456"), "#123456");
    assert.equal(formatCurrency(1850), "Rs. 1,850");
  });

  it("generates unique cryptographic public IDs with expected prefix", () => {
    const id1 = generatePublicId("prod");
    const id2 = generatePublicId("prod");
    assert.match(id1, /^prod_[a-f0-9]{24}$/);
    assert.notEqual(id1, id2);
  });

  it("builds predictable category-based Cloudinary folder paths", () => {
    assert.equal(
      buildCategoryMediaFolder("Loafers & Dress"),
      "factory-catalog/products/loafersdress"
    );
    assert.equal(
      buildCategoryMediaFolder("sneakers"),
      "factory-catalog/products/sneakers"
    );
    assert.equal(
      buildCategoryMediaFolder(undefined),
      "factory-catalog/products/uncategorized"
    );
  });
});

describe("parseJsonBody", () => {
  it("rejects non-JSON content types with 415", async () => {
    const req = new Request("http://localhost:3000/api/test", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: "hello",
    });
    await assert.rejects(() => parseJsonBody(req), (err: unknown) => {
      assert.ok(err instanceof AppError);
      assert.equal(err.statusCode, 415);
      return true;
    });
  });

  it("rejects oversized payloads with 413", async () => {
    const req = new Request("http://localhost:3000/api/test", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "content-length": "999999",
      },
      body: JSON.stringify({ a: 1 }),
    });
    await assert.rejects(() => parseJsonBody(req, 1024), (err: unknown) => {
      assert.ok(err instanceof AppError);
      assert.equal(err.statusCode, 413);
      return true;
    });
  });

  it("rejects empty JSON body with 400 and parses valid JSON", async () => {
    const emptyReq = new Request("http://localhost:3000/api/test", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "   ",
    });
    await assert.rejects(() => parseJsonBody(emptyReq), (err: unknown) => {
      assert.ok(err instanceof BadRequestError);
      assert.equal(err.statusCode, 400);
      return true;
    });

    const validReq = new Request("http://localhost:3000/api/test", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ok: true }),
    });
    assert.deepEqual(await parseJsonBody(validReq), { ok: true });
  });
});

describe("Standard API Responses & Error Handling", () => {
  const req = new Request("http://localhost:3000/api/admin/products");

  it("builds standard success and error envelopes", async () => {
    const okRes = apiSuccess(req, { count: 3 }, "Done", { status: 201 });
    assert.equal(okRes.status, 201);
    const okBody = await okRes.json();
    assert.equal(okBody.success, true);
    assert.equal(okBody.code, "SUCCESS");
    assert.equal(okBody.metadata.path, "/api/admin/products");

    const errRes = apiError(req, 404, "Missing", "NOT_FOUND");
    assert.equal(errRes.status, 404);
    const errBody = await errRes.json();
    assert.equal(errBody.success, false);
    assert.equal(errBody.data, null);
    assert.equal(errBody.code, "NOT_FOUND");
  });

  it("maps AppError, RateLimitError, ZodError, Mongo 11000, CastError, and unknown errors safely", async () => {
    const nfRes = handleApiError(req, new NotFoundError("Missing", "NOT_FOUND"));
    assert.equal(nfRes.status, 404);

    const rlRes = handleApiError(req, new RateLimitError(42));
    assert.equal(rlRes.status, 429);
    assert.equal(rlRes.headers.get("Retry-After"), "42");

    const zodRes = handleApiError(
      req,
      z.object({ name: z.string().min(3) }).safeParse({ name: "a" }).error
    );
    assert.equal(zodRes.status, 422);
    const zodBody = await zodRes.json();
    assert.ok(zodBody.data.fieldErrors.name);

    const dupRes = handleApiError(req, {
      code: 11000,
      keyPattern: { slug: 1 },
    });
    assert.equal(dupRes.status, 409);

    const castRes = handleApiError(req, { name: "CastError" });
    assert.equal(castRes.status, 400);

    const conflictRes = handleApiError(req, new ConflictError("Dup", "DUP"));
    assert.equal(conflictRes.status, 409);

    // Unknown error must mask sensitive internal message
    const unknownRes = handleApiError(
      req,
      new Error("mongodb://user:secret@host/db crashed")
    );
    assert.equal(unknownRes.status, 500);
    const unknownBody = await unknownRes.json();
    assert.equal(unknownBody.code, "INTERNAL_SERVER_ERROR");
    assert.equal(unknownBody.message.includes("secret"), false);
  });
});
