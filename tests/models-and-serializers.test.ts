import { describe, it } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { AdminModel } from "../src/server/models/admin.model";
import { CategoryModel } from "../src/server/models/category.model";
import { ProductModel } from "../src/server/models/product.model";
import {
  serializeAdmin,
  serializeCategory,
  serializeProduct,
} from "../src/server/serializers";

describe("Mongoose Models Validation", () => {
  it("validates AdminModel required fields and hides passwordHash by default", () => {
    const invalid = new AdminModel({ email: "a@b.com" });
    const err = invalid.validateSync();
    assert.ok(err);
    assert.ok(err.errors.publicId);
    assert.ok(err.errors.passwordHash);

    const passwordSelect = AdminModel.schema.path("passwordHash").options.select;
    assert.equal(passwordSelect, false);
  });

  it("validates CategoryModel required fields", () => {
    const invalid = new CategoryModel({ name: "Boots" });
    const err = invalid.validateSync();
    assert.ok(err);
    assert.ok(err.errors.publicId);
    assert.ok(err.errors.slug);
  });

  it("validates ProductModel pricing, colors, sizes, and exactly-one primary image", () => {
    const catObjId = new mongoose.Types.ObjectId();

    const valid = new ProductModel({
      publicId: "prod_0123456789abcdef01234567",
      name: "Loafer",
      slug: "loafer",
      category: catObjId,
      pairPrice: 1850,
      dozenDealEnabled: true,
      dozenDealPrice: 20500,
      status: "published",
      colors: [{ name: "Black" }],
      sizes: ["41", "42"],
      images: [
        {
          publicId: "factory-catalog/products/loafers/img_1",
          secureUrl: "https://res.cloudinary.com/demo/image/upload/img_1.jpg",
          alt: "Loafer",
          isPrimary: true,
        },
      ],
    });
    assert.equal(valid.validateSync(), undefined);

    const twoPrimaries = new ProductModel({
      ...valid.toObject(),
      images: [
        valid.images[0],
        { ...valid.images[0], publicId: "factory-catalog/products/loafers/img_2" },
      ],
    });
    assert.ok(twoPrimaries.validateSync()?.errors.images);
  });
});

describe("DTO Serializers", () => {
  it("serializeAdmin strips _id, __v, and passwordHash", () => {
    const now = new Date("2026-12-13T10:00:00Z");
    const doc = new AdminModel({
      publicId: "adm_0123456789abcdef01234567",
      email: "admin@example.com",
      passwordHash: "$argon2id$secret",
      role: "admin",
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    const dto = serializeAdmin(doc) as unknown as Record<string, unknown>;
    assert.equal(dto.publicId, "adm_0123456789abcdef01234567");
    assert.equal(dto.email, "admin@example.com");
    assert.equal("_id" in dto, false);
    assert.equal("__v" in dto, false);
    assert.equal("passwordHash" in dto, false);
  });

  it("serializeCategory strips _id and __v and includes optional productCount", () => {
    const now = new Date("2026-12-13T10:00:00Z");
    const doc = new CategoryModel({
      publicId: "cat_0123456789abcdef01234567",
      name: "Sneakers",
      slug: "sneakers",
      isVisible: true,
      createdAt: now,
      updatedAt: now,
    });

    const dto = serializeCategory(doc, 4) as unknown as Record<string, unknown>;
    assert.equal(dto.publicId, "cat_0123456789abcdef01234567");
    assert.equal(dto.productCount, 4);
    assert.equal("_id" in dto, false);
    assert.equal("__v" in dto, false);
    assert.equal("description" in dto, false);
  });

  it("serializeProduct exposes categoryPublicId & pricing without _id or ObjectId", () => {
    const now = new Date("2026-12-13T10:00:00Z");
    const catDoc = new CategoryModel({
      publicId: "cat_0123456789abcdef01234567",
      name: "Loafers",
      slug: "loafers",
      isVisible: true,
      createdAt: now,
      updatedAt: now,
    });

    const prodDoc = new ProductModel({
      publicId: "prod_0123456789abcdef01234567",
      name: "Soft Loafer",
      slug: "soft-loafer",
      category: catDoc,
      pairPrice: 1850,
      dozenDealEnabled: true,
      dozenDealPrice: 20500,
      status: "published",
      colors: [{ name: "Brown" }],
      sizes: ["41"],
      images: [
        {
          publicId: "factory-catalog/products/loafers/img_1",
          secureUrl: "https://res.cloudinary.com/demo/image/upload/img_1.jpg",
          alt: "Soft Loafer",
          isPrimary: true,
        },
      ],
      createdAt: now,
      updatedAt: now,
    });

    const dto = serializeProduct(prodDoc) as unknown as Record<string, unknown>;
    assert.equal(dto.publicId, "prod_0123456789abcdef01234567");
    assert.equal(dto.categoryPublicId, "cat_0123456789abcdef01234567");
    assert.equal(dto.pairPrice, 1850);
    assert.equal(dto.dozenDealEnabled, true);
    assert.equal(dto.dozenDealPrice, 20500);
    assert.equal("_id" in dto, false);
    assert.equal("__v" in dto, false);
  });
});
