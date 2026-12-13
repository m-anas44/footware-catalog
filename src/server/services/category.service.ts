import {
  ConflictError,
  NotFoundError,
} from "@/lib/server/errors/app-error";
import { generatePublicId } from "@/lib/server/utils/id";
import { categoryRepository } from "@/server/repositories/category.repository";
import { productRepository } from "@/server/repositories/product.repository";
import { serializeCategory } from "@/server/serializers";
import type { CategoryDTO } from "@/types/api";

export interface CreateCategoryInput {
  name: string;
  slug: string;
  description?: string;
  isVisible: boolean;
}

export interface UpdateCategoryInput {
  name?: string;
  slug?: string;
  description?: string;
  isVisible?: boolean;
}

export const categoryService = {
  async listPublicCategories(): Promise<CategoryDTO[]> {
    const [categories, visibleIds] = await Promise.all([
      categoryRepository.findAll({ onlyVisible: true }),
      categoryRepository.findVisibleByIds(),
    ]);

    const visibleSet = new Set(visibleIds.map((id) => String(id)));
    const { items: publishedProducts } =
      await productRepository.findPublicPaginated({
        page: 1,
        limit: 1000,
        visibleCategoryIds: visibleIds,
      });

    const countByCatId = new Map<string, number>();
    for (const product of publishedProducts) {
      const catId =
        typeof product.category === "object" && product.category !== null
          ? String(product.category._id)
          : String(product.category);
      if (visibleSet.has(catId)) {
        countByCatId.set(catId, (countByCatId.get(catId) ?? 0) + 1);
      }
    }

    return categories.map((category) =>
      serializeCategory(category, countByCatId.get(String(category._id)) ?? 0)
    );
  },

  async listAdminCategories(search?: string): Promise<CategoryDTO[]> {
    const [categories, countMap] = await Promise.all([
      categoryRepository.findAll({ search }),
      productRepository.countGroupedByCategory(),
    ]);

    return categories.map((category) =>
      serializeCategory(category, countMap.get(String(category._id)) ?? 0)
    );
  },

  async getAdminCategoryByPublicId(publicId: string): Promise<CategoryDTO> {
    const category = await categoryRepository.findByPublicId(publicId);
    if (!category) {
      throw new NotFoundError(
        "The requested category was not found.",
        "CATEGORY_NOT_FOUND"
      );
    }

    const productCount = await productRepository.countByCategoryObjectId(
      category._id
    );
    return serializeCategory(category, productCount);
  },

  async getPublicCategoryBySlug(slug: string): Promise<CategoryDTO> {
    const category = await categoryRepository.findBySlug(slug);
    if (!category || !category.isVisible) {
      throw new NotFoundError(
        "The requested category was not found.",
        "CATEGORY_NOT_FOUND"
      );
    }
    return serializeCategory(category);
  },

  async createCategory(input: CreateCategoryInput): Promise<CategoryDTO> {
    const normalizedSlug = input.slug.toLowerCase().trim();
    const existing = await categoryRepository.findBySlug(normalizedSlug);
    if (existing) {
      throw new ConflictError(
        `A category with slug "${normalizedSlug}" already exists.`,
        "CATEGORY_SLUG_EXISTS"
      );
    }

    const created = await categoryRepository.create({
      publicId: generatePublicId("cat"),
      name: input.name.trim(),
      slug: normalizedSlug,
      description: input.description?.trim() || undefined,
      isVisible: input.isVisible,
    });

    return serializeCategory(created, 0);
  },

  async updateCategory(
    publicId: string,
    input: UpdateCategoryInput
  ): Promise<CategoryDTO> {
    const existing = await categoryRepository.findByPublicId(publicId);
    if (!existing) {
      throw new NotFoundError(
        "The requested category was not found.",
        "CATEGORY_NOT_FOUND"
      );
    }

    let nextSlug: string | undefined;
    if (input.slug !== undefined) {
      nextSlug = input.slug.toLowerCase().trim();
      if (nextSlug !== existing.slug) {
        const duplicate = await categoryRepository.findBySlug(nextSlug);
        if (duplicate) {
          throw new ConflictError(
            `A category with slug "${nextSlug}" already exists.`,
            "CATEGORY_SLUG_EXISTS"
          );
        }
      }
    }

    const updated = await categoryRepository.updateByPublicId(publicId, {
      name: input.name?.trim(),
      slug: nextSlug,
      description: input.description,
      isVisible: input.isVisible,
    });

    if (!updated) {
      throw new NotFoundError(
        "The requested category was not found.",
        "CATEGORY_NOT_FOUND"
      );
    }

    const productCount = await productRepository.countByCategoryObjectId(
      updated._id
    );
    return serializeCategory(updated, productCount);
  },

  async deleteCategory(publicId: string): Promise<void> {
    const existing = await categoryRepository.findByPublicId(publicId);
    if (!existing) {
      throw new NotFoundError(
        "The requested category was not found.",
        "CATEGORY_NOT_FOUND"
      );
    }

    const productCount = await productRepository.countByCategoryObjectId(
      existing._id
    );
    if (productCount > 0) {
      throw new ConflictError(
        `Cannot delete "${existing.name}" because ${productCount} product(s) belong to this category. Reassign or delete those products first.`,
        "CATEGORY_HAS_PRODUCTS"
      );
    }

    await categoryRepository.deleteByPublicId(publicId);
  },
};
