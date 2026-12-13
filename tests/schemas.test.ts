import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loginSchema } from "../src/features/auth/schemas/auth-schema";
import {
  categoryPublicIdSchema,
  categorySchema,
  updateCategorySchema,
} from "../src/features/categories/schemas/category-schema";
import {
  adminProductQuerySchema,
  productPublicIdSchema,
  productSchema,
  publicProductQuerySchema,
  slugParamSchema,
  updateProductSchema,
} from "../src/features/products/schemas/product-schema";

const VALID_CAT_ID = "cat_0123456789abcdef01234567";
const VALID_PROD_ID = "prod_0123456789abcdef01234567";

describe("Auth Schemas", () => {
  it("accepts valid login credentials", () => {
    const res = loginSchema.safeParse({
      email: "  admin@example.com ",
      password: "securePassword123",
    });
    assert.equal(res.success, true);
    assert.equal(res.data.email, "admin@example.com");
  });

  it("rejects invalid email, empty password, and unexpected fields", () => {
    assert.equal(
      loginSchema.safeParse({ email: "not-an-email", password: "abc" }).success,
      false
    );
    assert.equal(
      loginSchema.safeParse({ email: "a@b.com", password: "" }).success,
      false
    );
    assert.equal(
      loginSchema.safeParse({
        email: "a@b.com",
        password: "secret",
        role: "admin",
      }).success,
      false
    );
  });
});

describe("Category Schemas", () => {
  it("accepts valid category input and optional empty description", () => {
    const res = categorySchema.safeParse({
      name: "Sneakers",
      slug: "sneakers",
      description: "",
      isVisible: true,
    });
    assert.equal(res.success, true);
  });

  it("rejects invalid slug, short name, and unexpected fields", () => {
    assert.equal(
      categorySchema.safeParse({
        name: "A",
        slug: "a-b",
        isVisible: true,
      }).success,
      false
    );
    assert.equal(
      categorySchema.safeParse({
        name: "Boots",
        slug: "Invalid Slug!",
        isVisible: true,
      }).success,
      false
    );
    assert.equal(
      categorySchema.safeParse({
        name: "Boots",
        slug: "boots",
        isVisible: true,
        _id: "123",
      }).success,
      false
    );
  });

  it("rejects empty updateCategorySchema and invalid categoryPublicId", () => {
    assert.equal(updateCategorySchema.safeParse({}).success, false);
    assert.equal(
      updateCategorySchema.safeParse({ isVisible: false }).success,
      true
    );
    assert.equal(categoryPublicIdSchema.safeParse(VALID_CAT_ID).success, true);
    assert.equal(categoryPublicIdSchema.safeParse("cat_bad").success, false);
  });
});

describe("Product Schemas", () => {
  const validProduct = {
    name: "Classic Leather Loafer",
    slug: "classic-leather-loafer",
    categoryPublicId: VALID_CAT_ID,
    description: "Soft leather upper",
    pairPrice: 1850,
    dozenDealEnabled: true,
    dozenDealPrice: 20500,
    status: "published" as const,
    colors: [{ name: "Black" }, { name: "Brown" }],
    sizes: ["40", "41", "42"],
    images: [
      {
        publicId: "factory-catalog/products/loafers/img_1",
        secureUrl: "https://res.cloudinary.com/demo/image/upload/img_1.jpg",
        alt: "Side view",
        isPrimary: true,
      },
    ],
  };

  it("accepts valid product with simple colors, pairPrice, and dozenDeal", () => {
    const res = productSchema.safeParse(validProduct);
    assert.equal(res.success, true);
  });

  it("rejects zero or negative pairPrice and invalid dozenDealPrice", () => {
    assert.equal(
      productSchema.safeParse({ ...validProduct, pairPrice: 0 }).success,
      false
    );
    assert.equal(
      productSchema.safeParse({ ...validProduct, pairPrice: -100 }).success,
      false
    );
    assert.equal(
      productSchema.safeParse({ ...validProduct, dozenDealPrice: -5 }).success,
      false
    );
  });

  it("enforces exactly one primary image, non-empty colors/sizes, and strict keys", () => {
    assert.equal(
      productSchema.safeParse({
        ...validProduct,
        images: [{ ...validProduct.images[0], isPrimary: false }],
      }).success,
      false
    );
    assert.equal(
      productSchema.safeParse({
        ...validProduct,
        images: [
          validProduct.images[0],
          { ...validProduct.images[0], publicId: "img_2", isPrimary: true },
        ],
      }).success,
      false
    );
    assert.equal(
      productSchema.safeParse({ ...validProduct, colors: [] }).success,
      false
    );
    assert.equal(
      productSchema.safeParse({ ...validProduct, sizes: [] }).success,
      false
    );
    assert.equal(
      productSchema.safeParse({ ...validProduct, _id: "hack" }).success,
      false
    );
  });

  it("validates updateProductSchema, IDs, slugs, and query schemas", () => {
    assert.equal(updateProductSchema.safeParse({}).success, false);
    assert.equal(
      updateProductSchema.safeParse({ pairPrice: 2000 }).success,
      true
    );
    assert.equal(productPublicIdSchema.safeParse(VALID_PROD_ID).success, true);
    assert.equal(productPublicIdSchema.safeParse("prod_123").success, false);
    assert.equal(slugParamSchema.safeParse("valid-slug-1").success, true);
    assert.equal(slugParamSchema.safeParse("Bad Slug").success, false);

    const adminQ = adminProductQuerySchema.parse({ page: "2", limit: "10" });
    assert.equal(adminQ.page, 2);
    assert.equal(adminQ.limit, 10);

    assert.equal(
      adminProductQuerySchema.safeParse({ limit: "999" }).success,
      false
    );
    assert.equal(
      publicProductQuerySchema.safeParse({ page: "0" }).success,
      false
    );
  });
});
