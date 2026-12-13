import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { v2 as cloudinary } from "cloudinary";
import mongoose from "mongoose";
import { hashPassword } from "../src/lib/auth/password";
import { ADMIN_AUTH_COOKIE_NAME } from "../src/lib/auth/session";
import {
  AppError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "../src/lib/server/errors/app-error";
import { AdminModel } from "../src/server/models/admin.model";
import { CategoryModel } from "../src/server/models/category.model";
import { ProductModel } from "../src/server/models/product.model";
import { adminRepository } from "../src/server/repositories/admin.repository";
import { categoryRepository } from "../src/server/repositories/category.repository";
import { productRepository } from "../src/server/repositories/product.repository";
import { authService } from "../src/server/services/auth.service";
import { categoryService } from "../src/server/services/category.service";
import {
  matchesImageMagicBytes,
  mediaService,
} from "../src/server/services/media.service";
import { productService } from "../src/server/services/product.service";
import { mockCookieStore } from "./setup/next-mocks.mjs";

const PNG_HEADER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const JPEG_HEADER = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
]);

describe("authService", () => {
  const origFind = adminRepository.findByEmailWithPassword;
  const origEnv = { ...process.env };

  beforeEach(() => {
    mockCookieStore.clear();
    process.env.JWT_SECRET = "test-jwt-secret-key-at-least-32-characters-long";
    process.env.JWT_ISSUER = "a-collection-test";
    process.env.JWT_AUDIENCE = "a-collection-admin-test";
  });

  afterEach(() => {
    adminRepository.findByEmailWithPassword = origFind;
    process.env = { ...origEnv };
    mockCookieStore.clear();
  });

  it("logs in active admin, sets HttpOnly cookie, and omits token from DTO", async () => {
    const hash = await hashPassword("ValidPass123!");
    const now = new Date();
    adminRepository.findByEmailWithPassword = async () =>
      new AdminModel({
        publicId: "adm_0123456789abcdef01234567",
        email: "admin@example.com",
        passwordHash: hash,
        role: "admin",
        isActive: true,
        createdAt: now,
        updatedAt: now,
      });

    const dto = await authService.login("admin@example.com", "ValidPass123!");
    assert.equal(dto.email, "admin@example.com");
    assert.equal("token" in dto, false);
    assert.ok(mockCookieStore.get(ADMIN_AUTH_COOKIE_NAME)?.value);

    await authService.logout();
    assert.equal(mockCookieStore.get(ADMIN_AUTH_COOKIE_NAME), undefined);
  });

  it("rejects unknown email, wrong password, and inactive admin", async () => {
    adminRepository.findByEmailWithPassword = async () => null;
    await assert.rejects(
      () => authService.login("missing@example.com", "Pass123!"),
      (err: unknown) => err instanceof UnauthorizedError
    );

    const hash = await hashPassword("ValidPass123!");
    const now = new Date();
    adminRepository.findByEmailWithPassword = async () =>
      new AdminModel({
        publicId: "adm_0123456789abcdef01234567",
        email: "admin@example.com",
        passwordHash: hash,
        role: "admin",
        isActive: false,
        createdAt: now,
        updatedAt: now,
      });

    await assert.rejects(
      () => authService.login("admin@example.com", "WrongPass"),
      (err: unknown) => err instanceof UnauthorizedError
    );

    await assert.rejects(
      () => authService.login("admin@example.com", "ValidPass123!"),
      (err: unknown) =>
        err instanceof ForbiddenError && err.code === "ADMIN_INACTIVE"
    );
  });
});

describe("categoryService", () => {
  const origFindBySlug = categoryRepository.findBySlug;
  const origFindByPublicId = categoryRepository.findByPublicId;
  const origCreate = categoryRepository.create;
  const origDelete = categoryRepository.deleteByPublicId;
  const origCountProd = productRepository.countByCategoryObjectId;

  afterEach(() => {
    categoryRepository.findBySlug = origFindBySlug;
    categoryRepository.findByPublicId = origFindByPublicId;
    categoryRepository.create = origCreate;
    categoryRepository.deleteByPublicId = origDelete;
    productRepository.countByCategoryObjectId = origCountProd;
  });

  it("rejects duplicate category slug with 409 ConflictError", async () => {
    const now = new Date();
    categoryRepository.findBySlug = async () =>
      new CategoryModel({
        publicId: "cat_0123456789abcdef01234567",
        name: "Sneakers",
        slug: "sneakers",
        isVisible: true,
        createdAt: now,
        updatedAt: now,
      });

    await assert.rejects(
      () =>
        categoryService.createCategory({
          name: "Sneakers",
          slug: "sneakers",
          isVisible: true,
        }),
      (err: unknown) =>
        err instanceof ConflictError && err.code === "CATEGORY_SLUG_EXISTS"
    );
  });

  it("prevents deleting a category containing products and deletes empty category", async () => {
    const now = new Date();
    const catDoc = new CategoryModel({
      publicId: "cat_0123456789abcdef01234567",
      name: "Boots",
      slug: "boots",
      isVisible: true,
      createdAt: now,
      updatedAt: now,
    });
    categoryRepository.findByPublicId = async () => catDoc;
    productRepository.countByCategoryObjectId = async () => 2;

    await assert.rejects(
      () => categoryService.deleteCategory(catDoc.publicId),
      (err: unknown) =>
        err instanceof ConflictError && err.code === "CATEGORY_HAS_PRODUCTS"
    );

    let deletedId = "";
    productRepository.countByCategoryObjectId = async () => 0;
    categoryRepository.deleteByPublicId = async (id) => {
      deletedId = id;
      return catDoc;
    };

    await categoryService.deleteCategory(catDoc.publicId);
    assert.equal(deletedId, catDoc.publicId);
  });

  it("throws 404 when public category is hidden or missing", async () => {
    const now = new Date();
    categoryRepository.findBySlug = async () =>
      new CategoryModel({
        publicId: "cat_0123456789abcdef01234567",
        name: "Hidden",
        slug: "hidden",
        isVisible: false,
        createdAt: now,
        updatedAt: now,
      });

    await assert.rejects(
      () => categoryService.getPublicCategoryBySlug("hidden"),
      (err: unknown) => err instanceof NotFoundError
    );
  });
});

describe("mediaService (parallel upload, rollback, magic bytes, cleanup)", () => {
  const origEnv = { ...process.env };
  const origUploadStream = cloudinary.uploader.upload_stream;
  const origDestroy = cloudinary.uploader.destroy;
  const origApiResource = cloudinary.api.resource;
  const origFindCat = categoryRepository.findByPublicId;
  const origIsRef = productRepository.isImageReferencedByOtherProduct;

  beforeEach(() => {
    process.env.CLOUDINARY_CLOUD_NAME = "demo-cloud";
    process.env.CLOUDINARY_API_KEY = "123456";
    process.env.CLOUDINARY_API_SECRET = "secret123";
  });

  afterEach(() => {
    process.env = { ...origEnv };
    cloudinary.uploader.upload_stream = origUploadStream;
    cloudinary.uploader.destroy = origDestroy;
    cloudinary.api.resource = origApiResource;
    categoryRepository.findByPublicId = origFindCat;
    productRepository.isImageReferencedByOtherProduct = origIsRef;
  });

  it("verifies magic bytes accurately and rejects spoofed extensions", async () => {
    assert.equal(matchesImageMagicBytes(PNG_HEADER, "image/png"), true);
    assert.equal(matchesImageMagicBytes(JPEG_HEADER, "image/jpeg"), true);
    assert.equal(matchesImageMagicBytes(PNG_HEADER, "image/jpeg"), false);

    const fakePng = new File([Buffer.from("not-a-real-png-binary")], "bad.png", {
      type: "image/png",
    });
    await assert.rejects(
      () => mediaService.uploadFiles([fakePng]),
      (err: unknown) => err instanceof AppError && err.statusCode === 415
    );
  });

  it("rejects empty, oversized (>5MB), unsupported MIME, and >10 files", async () => {
    await assert.rejects(
      () => mediaService.uploadFiles([]),
      (err: unknown) => err instanceof BadRequestError
    );

    const badMime = new File([PNG_HEADER], "a.svg", { type: "image/svg+xml" });
    await assert.rejects(
      () => mediaService.uploadFiles([badMime]),
      (err: unknown) => err instanceof AppError && err.statusCode === 415
    );

    const huge = new File([Buffer.alloc(5 * 1024 * 1024 + 10)], "big.png", {
      type: "image/png",
    });
    await assert.rejects(
      () => mediaService.uploadFiles([huge]),
      (err: unknown) => err instanceof AppError && err.statusCode === 413
    );

    const eleven = Array.from(
      { length: 11 },
      (_, i) => new File([PNG_HEADER], `${i}.png`, { type: "image/png" })
    );
    await assert.rejects(
      () => mediaService.uploadFiles(eleven),
      (err: unknown) => err instanceof BadRequestError
    );
  });

  it("uploads multiple files in parallel into category folder and rolls back on partial failure", async () => {
    const now = new Date();
    categoryRepository.findByPublicId = async () =>
      new CategoryModel({
        publicId: "cat_0123456789abcdef01234567",
        name: "Sneakers",
        slug: "sneakers",
        isVisible: true,
        createdAt: now,
        updatedAt: now,
      });

    let activeUploads = 0;
    let maxConcurrent = 0;
    const foldersSeen: string[] = [];

    (cloudinary.uploader.upload_stream as unknown) = (
      options: { folder?: string; public_id?: string },
      cb: (err: unknown, res?: { public_id: string; secure_url: string }) => void
    ) => {
      foldersSeen.push(options.folder ?? "");
      activeUploads += 1;
      maxConcurrent = Math.max(maxConcurrent, activeUploads);
      return {
        end() {
          setTimeout(() => {
            activeUploads -= 1;
            cb(null, {
              public_id: `${options.folder}/${options.public_id}`,
              secure_url: `https://res.cloudinary.com/demo-cloud/image/upload/${options.folder}/${options.public_id}.png`,
            });
          }, 15);
        },
      };
    };

    const files = [
      new File([PNG_HEADER], "1.png", { type: "image/png" }),
      new File([JPEG_HEADER], "2.jpg", { type: "image/jpeg" }),
      new File([PNG_HEADER], "3.png", { type: "image/png" }),
    ];

    const results = await mediaService.uploadFiles(
      files,
      "cat_0123456789abcdef01234567"
    );
    assert.equal(results.length, 3);
    assert.equal(maxConcurrent, 3);
    assert.deepEqual(foldersSeen, [
      "factory-catalog/products/sneakers",
      "factory-catalog/products/sneakers",
      "factory-catalog/products/sneakers",
    ]);

    // Test partial failure rollback
    let callNum = 0;
    const destroyed: string[] = [];
    (cloudinary.uploader.destroy as unknown) = async (publicId: string) => {
      destroyed.push(publicId);
      return { result: "ok" };
    };
    (cloudinary.uploader.upload_stream as unknown) = (
      options: { folder?: string; public_id?: string },
      cb: (err: unknown, res?: { public_id: string; secure_url: string }) => void
    ) => {
      const idx = ++callNum;
      return {
        end() {
          setTimeout(() => {
            if (idx === 2) {
              cb(new Error("Simulated failure"));
            } else {
              cb(null, {
                public_id: `${options.folder}/${options.public_id}`,
                secure_url: "https://res.cloudinary.com/demo-cloud/image/upload/x.png",
              });
            }
          }, 5);
        },
      };
    };

    await assert.rejects(
      () => mediaService.uploadFiles(files, "cat_0123456789abcdef01234567"),
      (err: unknown) => err instanceof AppError && err.statusCode === 502
    );
    assert.equal(destroyed.length, 2);
  });

  it("skips deleting Cloudinary assets still referenced by other products", async () => {
    const destroyed: string[] = [];
    productRepository.isImageReferencedByOtherProduct = async (publicId) =>
      publicId.endsWith("shared");
    (cloudinary.uploader.destroy as unknown) = async (publicId: string) => {
      destroyed.push(publicId);
      return { result: "ok" };
    };

    const res = await mediaService.deleteUnusedCloudinaryAssets([
      "factory-catalog/products/boots/shared",
      "factory-catalog/products/boots/orphan",
    ]);

    assert.deepEqual(res.skippedReferenced, [
      "factory-catalog/products/boots/shared",
    ]);
    assert.deepEqual(res.deleted, ["factory-catalog/products/boots/orphan"]);
    assert.deepEqual(destroyed, ["factory-catalog/products/boots/orphan"]);
  });

  it("rejects unauthorized folder image references", async () => {
    await assert.rejects(
      () =>
        mediaService.verifyAndNormalizeProductImages([
          {
            publicId: "external-bucket/hacked",
            secureUrl: "https://evil.com/x.jpg",
            alt: "Bad",
            isPrimary: true,
          },
        ]),
      (err: unknown) => err instanceof ValidationError
    );
  });
});

describe("productService", () => {
  const origFindCat = categoryRepository.findByPublicId;
  const origFindVisibleCat = categoryRepository.findVisibleByIds;
  const origFindProdBySlug = productRepository.findBySlug;
  const origCreateProd = productRepository.create;
  const origGetOverview = productRepository.getAdminOverviewData;

  afterEach(() => {
    categoryRepository.findByPublicId = origFindCat;
    categoryRepository.findVisibleByIds = origFindVisibleCat;
    productRepository.findBySlug = origFindProdBySlug;
    productRepository.create = origCreateProd;
    productRepository.getAdminOverviewData = origGetOverview;
  });

  it("auto-calculates 12-pair deal price when dozenDealEnabled=true and dozenDealPrice omitted", async () => {
    const now = new Date();
    const catDoc = new CategoryModel({
      publicId: "cat_0123456789abcdef01234567",
      name: "Loafers",
      slug: "loafers",
      isVisible: true,
      createdAt: now,
      updatedAt: now,
    });
    categoryRepository.findByPublicId = async () => catDoc;
    productRepository.findBySlug = async () => null;

    const origVerify = mediaService.verifyAndNormalizeProductImages;
    mediaService.verifyAndNormalizeProductImages = async (imgs) => imgs;

    let capturedDozenPrice: number | undefined;
    productRepository.create = async (record) => {
      capturedDozenPrice = record.dozenDealPrice;
      return new ProductModel({
        ...record,
        category: catDoc,
        createdAt: now,
        updatedAt: now,
      });
    };

    try {
      const created = await productService.createProduct({
        name: "Daily Loafer",
        slug: "daily-loafer",
        categoryPublicId: catDoc.publicId,
        pairPrice: 1500,
        dozenDealEnabled: true,
        status: "published",
        colors: [{ name: "Black" }],
        sizes: ["41", "42"],
        images: [
          {
            publicId: "factory-catalog/products/loafers/img_1",
            secureUrl: "https://res.cloudinary.com/demo/image/upload/img_1.jpg",
            alt: "Daily Loafer",
            isPrimary: true,
          },
        ],
      });
      assert.equal(capturedDozenPrice, 18000);
      assert.equal(created.dozenDealPrice, 18000);
    } finally {
      mediaService.verifyAndNormalizeProductImages = origVerify;
    }
  });

  it("returns aggregated admin overview stats in one call", async () => {
    categoryRepository.findVisibleByIds = async () => [
      new mongoose.Types.ObjectId(),
    ];
    productRepository.getAdminOverviewData = async () => ({
      totalProducts: 12,
      publishedCount: 9,
      draftCount: 3,
      publiclyVisibleCount: 7,
      recentProducts: [],
    });

    const overview = await productService.getAdminOverview();
    assert.equal(overview.stats.totalProducts, 12);
    assert.equal(overview.stats.publishedCount, 9);
    assert.equal(overview.stats.draftCount, 3);
    assert.equal(overview.stats.publiclyVisibleCount, 7);
    assert.deepEqual(overview.recentProducts, []);
  });
});
