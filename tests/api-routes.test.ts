import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { signAdminAccessToken } from "../src/lib/auth/token";
import { ADMIN_AUTH_COOKIE_NAME } from "../src/lib/auth/session";
import {
  ConflictError,
  NotFoundError,
} from "../src/lib/server/errors/app-error";
import { resetLoginRateLimit } from "../src/lib/server/middleware/rate-limit";
import { AdminModel } from "../src/server/models/admin.model";
import { adminRepository } from "../src/server/repositories/admin.repository";
import { authService } from "../src/server/services/auth.service";
import { categoryService } from "../src/server/services/category.service";
import { mediaService } from "../src/server/services/media.service";
import { productService } from "../src/server/services/product.service";

import { GET as getAdminOverview } from "../src/app/api/admin/overview/route";
import {
  GET as getAdminCategories,
  POST as postAdminCategory,
} from "../src/app/api/admin/categories/route";
import {
  DELETE as deleteAdminCategory,
  GET as getAdminCategory,
  PATCH as patchAdminCategory,
} from "../src/app/api/admin/categories/[publicId]/route";
import {
  GET as getAdminProducts,
  POST as postAdminProduct,
} from "../src/app/api/admin/products/route";
import {
  DELETE as deleteAdminProduct,
  GET as getAdminProduct,
  PATCH as patchAdminProduct,
} from "../src/app/api/admin/products/[publicId]/route";
import { POST as uploadProductImages } from "../src/app/api/admin/products/upload/route";
import { POST as postLogin } from "../src/app/api/auth/login/route";
import { POST as postLogout } from "../src/app/api/auth/logout/route";
import { GET as getMe } from "../src/app/api/auth/me/route";
import { GET as getPublicCategories } from "../src/app/api/public/categories/route";
import { GET as getPublicProducts } from "../src/app/api/public/products/route";
import { GET as getPublicProductBySlug } from "../src/app/api/public/products/[slug]/route";
import { mockCookieStore } from "./setup/next-mocks.mjs";

const VALID_CAT_ID = "cat_0123456789abcdef01234567";
const VALID_PROD_ID = "prod_0123456789abcdef01234567";

const CSRF_HEADERS = {
  host: "localhost:3000",
  origin: "http://localhost:3000",
  "x-requested-with": "XMLHttpRequest",
};

async function setValidAdminSession() {
  const token = await signAdminAccessToken({
    sub: "adm_0123456789abcdef01234567",
    role: "admin",
  });
  mockCookieStore.set(ADMIN_AUTH_COOKIE_NAME, token);
  // Mock AdminModel.findOne used by requireAdminAuth
  (AdminModel as unknown as { findOne: unknown }).findOne = () => ({
    exec: async () =>
      new AdminModel({
        publicId: "adm_0123456789abcdef01234567",
        email: "admin@example.com",
        passwordHash: "$argon2id$hash",
        role: "admin",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
  });
}

describe("API Route Handlers — Auth, Admin & Public", () => {
  const origEnv = { ...process.env };
  const origAdminFindOne = AdminModel.findOne;
  const origAuthLogin = authService.login;
  const origAuthLogout = authService.logout;
  const origListAdminCats = categoryService.listAdminCategories;
  const origCreateCat = categoryService.createCategory;
  const origGetAdminCat = categoryService.getAdminCategoryByPublicId;
  const origUpdateCat = categoryService.updateCategory;
  const origDeleteCat = categoryService.deleteCategory;
  const origListPublicCats = categoryService.listPublicCategories;
  const origListAdminProds = productService.listAdminProducts;
  const origCreateProd = productService.createProduct;
  const origGetAdminProd = productService.getAdminProductByPublicId;
  const origUpdateProd = productService.updateProduct;
  const origDeleteProd = productService.deleteProduct;
  const origOverview = productService.getAdminOverview;
  const origListPublicProds = productService.listPublicProducts;
  const origGetPublicProdSlug = productService.getPublicProductBySlug;
  const origUploadFiles = mediaService.uploadFiles;

  beforeEach(() => {
    mockCookieStore.clear();
    process.env.JWT_SECRET = "test-jwt-secret-key-at-least-32-characters-long";
    process.env.JWT_ISSUER = "a-collection-test";
    process.env.JWT_AUDIENCE = "a-collection-admin-test";
    process.env.MONGODB_URI = "mongodb://localhost:27017/test";
    // Stub mongoose connection readyState=1 via global cache + _readyState
    (globalThis as unknown as { __mongooseCache?: unknown }).__mongooseCache = {
      conn: mongoose,
      promise: Promise.resolve(mongoose),
    };
    (mongoose.connection as unknown as { _readyState: number })._readyState = 1;
    mongoose.connect = async () => mongoose;
    resetLoginRateLimit("login:unknown");
  });

  afterEach(() => {
    process.env = { ...origEnv };
    AdminModel.findOne = origAdminFindOne;
    authService.login = origAuthLogin;
    authService.logout = origAuthLogout;
    categoryService.listAdminCategories = origListAdminCats;
    categoryService.createCategory = origCreateCat;
    categoryService.getAdminCategoryByPublicId = origGetAdminCat;
    categoryService.updateCategory = origUpdateCat;
    categoryService.deleteCategory = origDeleteCat;
    categoryService.listPublicCategories = origListPublicCats;
    productService.listAdminProducts = origListAdminProds;
    productService.createProduct = origCreateProd;
    productService.getAdminProductByPublicId = origGetAdminProd;
    productService.updateProduct = origUpdateProd;
    productService.deleteProduct = origDeleteProd;
    productService.getAdminOverview = origOverview;
    productService.listPublicProducts = origListPublicProds;
    productService.getPublicProductBySlug = origGetPublicProdSlug;
    mediaService.uploadFiles = origUploadFiles;
    mockCookieStore.clear();
    void adminRepository;
  });

  it("enforces CSRF (403) and validation (422) on /api/auth/login and handles /api/auth/me + logout", async () => {
    const noCsrfReq = new Request("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "a@b.com", password: "pass" }),
    });
    assert.equal((await postLogin(noCsrfReq)).status, 403);

    const badBodyReq = new Request("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { ...CSRF_HEADERS, "content-type": "application/json" },
      body: JSON.stringify({ email: "bad-email", password: "" }),
    });
    assert.equal((await postLogin(badBodyReq)).status, 422);

    authService.login = async () => ({
      publicId: "adm_0123456789abcdef01234567",
      email: "admin@example.com",
      role: "admin",
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    const okLoginReq = new Request("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { ...CSRF_HEADERS, "content-type": "application/json" },
      body: JSON.stringify({ email: "admin@example.com", password: "secret" }),
    });
    assert.equal((await postLogin(okLoginReq)).status, 200);

    // /api/auth/me unauthenticated -> 401
    const meUnauth = await getMe(
      new Request("http://localhost:3000/api/auth/me")
    );
    assert.equal(meUnauth.status, 401);

    // /api/auth/me authenticated -> 200
    await setValidAdminSession();
    const meAuth = await getMe(new Request("http://localhost:3000/api/auth/me"));
    assert.equal(meAuth.status, 200);

    // /api/auth/logout -> 200
    authService.logout = async () => undefined;
    const logoutRes = await postLogout(
      new Request("http://localhost:3000/api/auth/logout", {
        method: "POST",
        headers: CSRF_HEADERS,
      })
    );
    assert.equal(logoutRes.status, 200);
  });

  it("protects /api/admin/* with 401 when unauthenticated and serves overview", async () => {
    const unauthOverview = await getAdminOverview(
      new Request("http://localhost:3000/api/admin/overview")
    );
    assert.equal(unauthOverview.status, 401);

    await setValidAdminSession();
    productService.getAdminOverview = async () => ({
      stats: {
        totalProducts: 3,
        publishedCount: 2,
        draftCount: 1,
        publiclyVisibleCount: 2,
      },
      recentProducts: [],
    });

    const okOverview = await getAdminOverview(
      new Request("http://localhost:3000/api/admin/overview")
    );
    assert.equal(okOverview.status, 200);
    const body = await okOverview.json();
    assert.equal(body.data.stats.totalProducts, 3);
  });

  it("handles /api/admin/categories and /api/admin/categories/[publicId] CRUD & exceptions", async () => {
    await setValidAdminSession();

    categoryService.listAdminCategories = async () => [];
    const listRes = await getAdminCategories(
      new Request("http://localhost:3000/api/admin/categories")
    );
    assert.equal(listRes.status, 200);

    categoryService.createCategory = async (input) => ({
      publicId: VALID_CAT_ID,
      name: input.name,
      slug: input.slug,
      isVisible: input.isVisible,
      productCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    const createRes = await postAdminCategory(
      new Request("http://localhost:3000/api/admin/categories", {
        method: "POST",
        headers: { ...CSRF_HEADERS, "content-type": "application/json" },
        body: JSON.stringify({
          name: "Sneakers",
          slug: "sneakers",
          isVisible: true,
        }),
      })
    );
    assert.equal(createRes.status, 201);

    // Invalid publicId -> 422
    const badIdRes = await getAdminCategory(
      new Request("http://localhost:3000/api/admin/categories/bad"),
      { params: Promise.resolve({ publicId: "bad" }) } as never
    );
    assert.equal(badIdRes.status, 422);

    // Not found -> 404
    categoryService.getAdminCategoryByPublicId = async () => {
      throw new NotFoundError("Missing", "CATEGORY_NOT_FOUND");
    };
    const nfRes = await getAdminCategory(
      new Request(`http://localhost:3000/api/admin/categories/${VALID_CAT_ID}`),
      { params: Promise.resolve({ publicId: VALID_CAT_ID }) } as never
    );
    assert.equal(nfRes.status, 404);

    // PATCH -> 200
    categoryService.updateCategory = async () => ({
      publicId: VALID_CAT_ID,
      name: "Sneakers",
      slug: "sneakers",
      isVisible: false,
      productCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    const patchRes = await patchAdminCategory(
      new Request(`http://localhost:3000/api/admin/categories/${VALID_CAT_ID}`, {
        method: "PATCH",
        headers: { ...CSRF_HEADERS, "content-type": "application/json" },
        body: JSON.stringify({ isVisible: false }),
      }),
      { params: Promise.resolve({ publicId: VALID_CAT_ID }) } as never
    );
    assert.equal(patchRes.status, 200);

    // DELETE with products -> 409
    categoryService.deleteCategory = async () => {
      throw new ConflictError("Has products", "CATEGORY_HAS_PRODUCTS");
    };
    const delConflict = await deleteAdminCategory(
      new Request(`http://localhost:3000/api/admin/categories/${VALID_CAT_ID}`, {
        method: "DELETE",
        headers: CSRF_HEADERS,
      }),
      { params: Promise.resolve({ publicId: VALID_CAT_ID }) } as never
    );
    assert.equal(delConflict.status, 409);
  });

  it("handles /api/admin/products, /[publicId], and /upload routes & exceptions", async () => {
    await setValidAdminSession();

    productService.listAdminProducts = async () => ({
      items: [],
      pagination: {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    });
    const listRes = await getAdminProducts(
      new Request("http://localhost:3000/api/admin/products?page=1&limit=10")
    );
    assert.equal(listRes.status, 200);

    productService.createProduct = async (input) => ({
      publicId: VALID_PROD_ID,
      name: input.name,
      slug: input.slug,
      categoryPublicId: input.categoryPublicId,
      pairPrice: input.pairPrice,
      dozenDealEnabled: Boolean(input.dozenDealEnabled),
      dozenDealPrice: input.dozenDealPrice,
      status: input.status,
      colors: input.colors,
      sizes: input.sizes,
      images: input.images,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    const createRes = await postAdminProduct(
      new Request("http://localhost:3000/api/admin/products", {
        method: "POST",
        headers: { ...CSRF_HEADERS, "content-type": "application/json" },
        body: JSON.stringify({
          name: "Runner",
          slug: "runner",
          categoryPublicId: VALID_CAT_ID,
          pairPrice: 2000,
          dozenDealEnabled: true,
          dozenDealPrice: 22000,
          status: "published",
          colors: [{ name: "Black" }],
          sizes: ["42"],
          images: [
            {
              publicId: "factory-catalog/products/sneakers/img_1",
              secureUrl: "https://res.cloudinary.com/demo/image/upload/a.png",
              alt: "Runner",
              isPrimary: true,
            },
          ],
        }),
      })
    );
    assert.equal(createRes.status, 201);

    productService.getAdminProductByPublicId = async () => {
      throw new NotFoundError("Not found", "PRODUCT_NOT_FOUND");
    };
    const getMissing = await getAdminProduct(
      new Request(`http://localhost:3000/api/admin/products/${VALID_PROD_ID}`),
      { params: Promise.resolve({ publicId: VALID_PROD_ID }) } as never
    );
    assert.equal(getMissing.status, 404);

    productService.updateProduct = async () => ({
      publicId: VALID_PROD_ID,
      name: "Runner Pro",
      slug: "runner",
      categoryPublicId: VALID_CAT_ID,
      pairPrice: 2100,
      dozenDealEnabled: false,
      status: "draft",
      colors: [{ name: "Black" }],
      sizes: ["42"],
      images: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    const patchRes = await patchAdminProduct(
      new Request(`http://localhost:3000/api/admin/products/${VALID_PROD_ID}`, {
        method: "PATCH",
        headers: { ...CSRF_HEADERS, "content-type": "application/json" },
        body: JSON.stringify({ pairPrice: 2100 }),
      }),
      { params: Promise.resolve({ publicId: VALID_PROD_ID }) } as never
    );
    assert.equal(patchRes.status, 200);

    productService.deleteProduct = async () => undefined;
    const delRes = await deleteAdminProduct(
      new Request(`http://localhost:3000/api/admin/products/${VALID_PROD_ID}`, {
        method: "DELETE",
        headers: CSRF_HEADERS,
      }),
      { params: Promise.resolve({ publicId: VALID_PROD_ID }) } as never
    );
    assert.equal(delRes.status, 200);

    // Upload route: non-multipart -> 415
    const nonMultipart = await uploadProductImages(
      new Request("http://localhost:3000/api/admin/products/upload", {
        method: "POST",
        headers: { ...CSRF_HEADERS, "content-type": "application/json" },
        body: "{}",
      })
    );
    assert.equal(nonMultipart.status, 415);

    // Upload route: valid multipart -> 201
    mediaService.uploadFiles = async () => [
      {
        publicId: "factory-catalog/products/sneakers/img_1",
        secureUrl: "https://res.cloudinary.com/demo/image/upload/img_1.png",
      },
    ];
    const fd = new FormData();
    fd.append("categoryPublicId", VALID_CAT_ID);
    fd.append("files", new File([new Uint8Array([1, 2, 3])], "a.png", { type: "image/png" }));
    const uploadOk = await uploadProductImages(
      new Request("http://localhost:3000/api/admin/products/upload", {
        method: "POST",
        headers: CSRF_HEADERS,
        body: fd,
      })
    );
    assert.equal(uploadOk.status, 201);
  });

  it("handles /api/public/* routes and 404/422 edge cases", async () => {
    categoryService.listPublicCategories = async () => [];
    const pubCats = await getPublicCategories(
      new Request("http://localhost:3000/api/public/categories")
    );
    assert.equal(pubCats.status, 200);

    productService.listPublicProducts = async () => ({
      items: [],
      pagination: {
        page: 1,
        limit: 50,
        total: 0,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    });
    const pubProds = await getPublicProducts(
      new Request("http://localhost:3000/api/public/products?search=loafer")
    );
    assert.equal(pubProds.status, 200);

    const badSlug = await getPublicProductBySlug(
      new Request("http://localhost:3000/api/public/products/Bad%20Slug"),
      { params: Promise.resolve({ slug: "Bad Slug" }) } as never
    );
    assert.equal(badSlug.status, 422);

    productService.getPublicProductBySlug = async () => {
      throw new NotFoundError("Not found", "PRODUCT_NOT_FOUND");
    };
    const missingSlug = await getPublicProductBySlug(
      new Request("http://localhost:3000/api/public/products/missing-shoe"),
      { params: Promise.resolve({ slug: "missing-shoe" }) } as never
    );
    assert.equal(missingSlug.status, 404);
  });
});
