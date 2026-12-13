import type { Types } from "mongoose";
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from "@/lib/server/errors/app-error";
import { generatePublicId } from "@/lib/server/utils/id";
import { categoryRepository } from "@/server/repositories/category.repository";
import { productRepository } from "@/server/repositories/product.repository";
import { serializeProduct } from "@/server/serializers";
import { mediaService } from "@/server/services/media.service";
import type {
  AdminOverviewDTO,
  PaginatedProductsDTO,
  ProductColorDTO,
  ProductDTO,
  ProductImageDTO,
} from "@/types/api";

export interface AdminListProductsInput {
  page?: number;
  limit?: number;
  search?: string;
  categoryPublicId?: string;
  status?: "draft" | "published";
  sortBy?: "createdAt" | "updatedAt" | "name";
  sortOrder?: "asc" | "desc";
}

export interface PublicListProductsInput {
  page?: number;
  limit?: number;
  search?: string;
  categorySlug?: string;
  categoryPublicId?: string;
}

export interface CreateProductInput {
  name: string;
  slug: string;
  categoryPublicId: string;
  description?: string;
  pairPrice: number;
  dozenDealEnabled?: boolean;
  dozenDealPrice?: number;
  status: "draft" | "published";
  colors: ProductColorDTO[];
  sizes: string[];
  images: ProductImageDTO[];
}

export interface UpdateProductInput {
  name?: string;
  slug?: string;
  categoryPublicId?: string;
  description?: string;
  pairPrice?: number;
  dozenDealEnabled?: boolean;
  dozenDealPrice?: number;
  status?: "draft" | "published";
  colors?: ProductColorDTO[];
  sizes?: string[];
  images?: ProductImageDTO[];
}

function buildPaginationMeta(page: number, limit: number, total: number) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

export const productService = {
  async listAdminProducts(
    input: AdminListProductsInput
  ): Promise<PaginatedProductsDTO> {
    const page = Math.max(1, input.page ?? 1);
    const limit = Math.min(100, Math.max(1, input.limit ?? 20));

    let categoryObjectId: Types.ObjectId | undefined;
    if (input.categoryPublicId && input.categoryPublicId !== "all") {
      const cat = await categoryRepository.findByPublicId(
        input.categoryPublicId
      );
      if (!cat) {
        return {
          items: [],
          pagination: buildPaginationMeta(page, limit, 0),
        };
      }
      categoryObjectId = cat._id;
    }

    const { items, total } = await productRepository.findAdminPaginated({
      page,
      limit,
      search: input.search,
      categoryObjectId,
      status: input.status,
      sortBy: input.sortBy,
      sortOrder: input.sortOrder,
    });

    return {
      items: items.map(serializeProduct),
      pagination: buildPaginationMeta(page, limit, total),
    };
  },

  async listPublicProducts(
    input: PublicListProductsInput
  ): Promise<PaginatedProductsDTO> {
    const page = Math.max(1, input.page ?? 1);
    const limit = Math.min(100, Math.max(1, input.limit ?? 50));

    const visibleCategoryIds = await categoryRepository.findVisibleByIds();
    if (visibleCategoryIds.length === 0) {
      return {
        items: [],
        pagination: buildPaginationMeta(page, limit, 0),
      };
    }

    let categoryObjectId: Types.ObjectId | undefined;
    if (input.categorySlug) {
      const category = await categoryRepository.findBySlug(input.categorySlug);
      if (!category || !category.isVisible) {
        return {
          items: [],
          pagination: buildPaginationMeta(page, limit, 0),
        };
      }
      categoryObjectId = category._id;
    } else if (input.categoryPublicId && input.categoryPublicId !== "all") {
      const category = await categoryRepository.findByPublicId(
        input.categoryPublicId
      );
      if (!category || !category.isVisible) {
        return {
          items: [],
          pagination: buildPaginationMeta(page, limit, 0),
        };
      }
      categoryObjectId = category._id;
    }

    const { items, total } = await productRepository.findPublicPaginated({
      page,
      limit,
      search: input.search,
      visibleCategoryIds,
      categoryObjectId,
    });

    return {
      items: items.map(serializeProduct),
      pagination: buildPaginationMeta(page, limit, total),
    };
  },

  async getAdminProductByPublicId(publicId: string): Promise<ProductDTO> {
    const product = await productRepository.findByPublicId(publicId);
    if (!product) {
      throw new NotFoundError(
        "The requested product was not found.",
        "PRODUCT_NOT_FOUND"
      );
    }
    return serializeProduct(product);
  },

  async getPublicProductBySlug(slug: string): Promise<ProductDTO> {
    const visibleCategoryIds = await categoryRepository.findVisibleByIds();
    const product = await productRepository.findPublicBySlug(
      slug,
      visibleCategoryIds
    );
    if (!product) {
      throw new NotFoundError(
        "The requested product was not found.",
        "PRODUCT_NOT_FOUND"
      );
    }
    return serializeProduct(product);
  },

  async createProduct(input: CreateProductInput): Promise<ProductDTO> {
    const normalizedSlug = input.slug.toLowerCase().trim();

    const [category, existingBySlug] = await Promise.all([
      categoryRepository.findByPublicId(input.categoryPublicId),
      productRepository.findBySlug(normalizedSlug),
    ]);

    if (!category) {
      throw new BadRequestError(
        "The selected category does not exist.",
        "CATEGORY_NOT_FOUND"
      );
    }

    if (existingBySlug) {
      throw new ConflictError(
        `A product with slug "${normalizedSlug}" already exists.`,
        "PRODUCT_SLUG_EXISTS"
      );
    }

    const verifiedImages = await mediaService.verifyAndNormalizeProductImages(
      input.images
    );

    const created = await productRepository.create({
      publicId: generatePublicId("prod"),
      name: input.name.trim(),
      slug: normalizedSlug,
      category: category._id,
      description: input.description?.trim() || undefined,
      pairPrice: input.pairPrice,
      dozenDealEnabled: Boolean(input.dozenDealEnabled),
      dozenDealPrice: input.dozenDealEnabled
        ? (input.dozenDealPrice ?? input.pairPrice * 12)
        : undefined,
      status: input.status,
      colors: input.colors.map((c) => ({
        name: c.name.trim(),
        ...(c.hex?.trim() ? { hex: c.hex.trim() } : {}),
      })),
      sizes: Array.from(new Set(input.sizes.map((s) => s.trim()))),
      images: verifiedImages,
    });

    return serializeProduct(created);
  },

  async updateProduct(
    publicId: string,
    input: UpdateProductInput
  ): Promise<ProductDTO> {
    const existing = await productRepository.findByPublicId(publicId);
    if (!existing) {
      throw new NotFoundError(
        "The requested product was not found.",
        "PRODUCT_NOT_FOUND"
      );
    }

    let nextCategoryObjectId: Types.ObjectId | undefined;
    if (input.categoryPublicId !== undefined) {
      const category = await categoryRepository.findByPublicId(
        input.categoryPublicId
      );
      if (!category) {
        throw new BadRequestError(
          "The selected category does not exist.",
          "CATEGORY_NOT_FOUND"
        );
      }
      nextCategoryObjectId = category._id;
    }

    let nextSlug: string | undefined;
    if (input.slug !== undefined) {
      nextSlug = input.slug.toLowerCase().trim();
      if (nextSlug !== existing.slug) {
        const duplicate = await productRepository.findBySlug(nextSlug);
        if (duplicate) {
          throw new ConflictError(
            `A product with slug "${nextSlug}" already exists.`,
            "PRODUCT_SLUG_EXISTS"
          );
        }
      }
    }

    let nextImages: ProductImageDTO[] | undefined;
    let removedImagePublicIds: string[] = [];

    if (input.images !== undefined) {
      const existingImages: ProductImageDTO[] = existing.images.map((img) => ({
        publicId: img.publicId,
        secureUrl: img.secureUrl,
        alt: img.alt,
        isPrimary: img.isPrimary,
      }));

      nextImages = await mediaService.verifyAndNormalizeProductImages(
        input.images,
        existingImages
      );

      const keptPublicIds = new Set(nextImages.map((img) => img.publicId));
      removedImagePublicIds = existingImages
        .filter((img) => !keptPublicIds.has(img.publicId))
        .map((img) => img.publicId);
    }

    const nextPairPrice = input.pairPrice ?? existing.pairPrice;
    const nextDozenDealEnabled =
      input.dozenDealEnabled ?? existing.dozenDealEnabled;
    let nextDozenDealPrice: number | null | undefined;
    if (input.dozenDealEnabled === false) {
      nextDozenDealPrice = null;
    } else if (nextDozenDealEnabled) {
      if (input.dozenDealPrice !== undefined) {
        nextDozenDealPrice = input.dozenDealPrice;
      } else if (input.dozenDealEnabled === true && existing.dozenDealPrice === undefined) {
        nextDozenDealPrice = nextPairPrice * 12;
      }
    }

    const updated = await productRepository.updateByPublicId(publicId, {
      name: input.name?.trim(),
      slug: nextSlug,
      category: nextCategoryObjectId,
      description: input.description,
      pairPrice: input.pairPrice,
      dozenDealEnabled: input.dozenDealEnabled,
      dozenDealPrice: nextDozenDealPrice,
      status: input.status,
      colors: input.colors?.map((c) => ({
        name: c.name.trim(),
        ...(c.hex?.trim() ? { hex: c.hex.trim() } : {}),
      })),
      sizes: input.sizes
        ? Array.from(new Set(input.sizes.map((s) => s.trim())))
        : undefined,
      images: nextImages,
    });

    if (!updated) {
      throw new NotFoundError(
        "The requested product was not found.",
        "PRODUCT_NOT_FOUND"
      );
    }

    if (removedImagePublicIds.length > 0) {
      await mediaService.deleteUnusedCloudinaryAssets(
        removedImagePublicIds,
        publicId
      );
    }

    return serializeProduct(updated);
  },

  async getAdminOverview(): Promise<AdminOverviewDTO> {
    const visibleCategoryIds = await categoryRepository.findVisibleByIds();
    const overview = await productRepository.getAdminOverviewData(
      visibleCategoryIds
    );
    return {
      stats: {
        totalProducts: overview.totalProducts,
        publishedCount: overview.publishedCount,
        draftCount: overview.draftCount,
        publiclyVisibleCount: overview.publiclyVisibleCount,
      },
      recentProducts: overview.recentProducts.map(serializeProduct),
    };
  },

  async deleteProduct(publicId: string): Promise<void> {
    const existing = await productRepository.findByPublicId(publicId);
    if (!existing) {
      throw new NotFoundError(
        "The requested product was not found.",
        "PRODUCT_NOT_FOUND"
      );
    }

    const imagePublicIds = existing.images.map((img) => img.publicId);
    await productRepository.deleteByPublicId(publicId);

    if (imagePublicIds.length > 0) {
      await mediaService.deleteUnusedCloudinaryAssets(imagePublicIds, publicId);
    }
  },
};
