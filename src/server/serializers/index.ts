import type { AdminDocument } from "@/server/models/admin.model";
import type { CategoryDocument } from "@/server/models/category.model";
import type { ProductDocument } from "@/server/models/product.model";
import type {
  AdminUserDTO,
  CategoryDTO,
  ProductCategorySummaryDTO,
  ProductDTO,
} from "@/types/api";

export function serializeAdmin(doc: AdminDocument): AdminUserDTO {
  return {
    publicId: doc.publicId,
    email: doc.email,
    role: doc.role,
    isActive: doc.isActive,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function serializeCategory(
  doc: CategoryDocument,
  productCount?: number
): CategoryDTO {
  return {
    publicId: doc.publicId,
    name: doc.name,
    slug: doc.slug,
    ...(doc.description ? { description: doc.description } : {}),
    isVisible: doc.isVisible,
    ...(productCount !== undefined ? { productCount } : {}),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function isPopulatedCategory(
  value: ProductDocument["category"]
): value is CategoryDocument {
  return (
    typeof value === "object" &&
    value !== null &&
    "publicId" in value &&
    typeof value.publicId === "string"
  );
}

export function serializeProduct(doc: ProductDocument): ProductDTO {
  let categorySummary: ProductCategorySummaryDTO | undefined;
  let categoryPublicId = "";

  if (isPopulatedCategory(doc.category)) {
    categoryPublicId = doc.category.publicId;
    categorySummary = {
      publicId: doc.category.publicId,
      name: doc.category.name,
      slug: doc.category.slug,
      isVisible: doc.category.isVisible,
    };
  }

  return {
    publicId: doc.publicId,
    name: doc.name,
    slug: doc.slug,
    categoryPublicId,
    ...(categorySummary ? { category: categorySummary } : {}),
    ...(doc.description ? { description: doc.description } : {}),
    pairPrice: doc.pairPrice ?? 0,
    dozenDealEnabled: Boolean(doc.dozenDealEnabled),
    ...(doc.dozenDealEnabled && doc.dozenDealPrice !== undefined
      ? { dozenDealPrice: doc.dozenDealPrice }
      : {}),
    status: doc.status,
    colors: doc.colors.map((color) => ({
      name: color.name,
      ...(color.hex ? { hex: color.hex } : {}),
    })),
    sizes: [...doc.sizes],
    images: doc.images.map((image) => ({
      publicId: image.publicId,
      secureUrl: image.secureUrl,
      alt: image.alt,
      isPrimary: image.isPrimary,
    })),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}
