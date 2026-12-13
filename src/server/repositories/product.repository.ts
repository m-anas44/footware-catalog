import type { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import {
  ProductModel,
  type ProductColorSubdoc,
  type ProductDocument,
  type ProductImageSubdoc,
} from "@/server/models/product.model";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export interface AdminProductQuery {
  page: number;
  limit: number;
  search?: string;
  categoryObjectId?: Types.ObjectId;
  status?: "draft" | "published";
  sortBy?: "createdAt" | "updatedAt" | "name";
  sortOrder?: "asc" | "desc";
}

export interface PublicProductQuery {
  page: number;
  limit: number;
  search?: string;
  visibleCategoryIds: Types.ObjectId[];
  categoryObjectId?: Types.ObjectId;
}

export interface CreateProductRecord {
  publicId: string;
  name: string;
  slug: string;
  category: Types.ObjectId;
  description?: string;
  pairPrice: number;
  dozenDealEnabled: boolean;
  dozenDealPrice?: number;
  status: "draft" | "published";
  colors: ProductColorSubdoc[];
  sizes: string[];
  images: ProductImageSubdoc[];
}

export interface UpdateProductRecord {
  name?: string;
  slug?: string;
  category?: Types.ObjectId;
  description?: string;
  pairPrice?: number;
  dozenDealEnabled?: boolean;
  dozenDealPrice?: number | null;
  status?: "draft" | "published";
  colors?: ProductColorSubdoc[];
  sizes?: string[];
  images?: ProductImageSubdoc[];
}

export const productRepository = {
  async findAdminPaginated(query: AdminProductQuery): Promise<{
    items: ProductDocument[];
    total: number;
  }> {
    await connectToDatabase();
    const filter: Record<string, unknown> = {};

    if (query.categoryObjectId) {
      filter.category = query.categoryObjectId;
    }
    if (query.status) {
      filter.status = query.status;
    }
    if (query.search?.trim()) {
      const pattern = new RegExp(escapeRegex(query.search.trim()), "i");
      filter.$or = [
        { name: pattern },
        { slug: pattern },
        { description: pattern },
        { "colors.name": pattern },
      ];
    }

    const sortField = query.sortBy ?? "createdAt";
    const sortDir = query.sortOrder === "asc" ? 1 : -1;
    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      ProductModel.find(filter)
        .populate("category", "publicId name slug isVisible")
        .sort({ [sortField]: sortDir })
        .skip(skip)
        .limit(query.limit)
        .exec(),
      ProductModel.countDocuments(filter).exec(),
    ]);

    return { items, total };
  },

  async findPublicPaginated(query: PublicProductQuery): Promise<{
    items: ProductDocument[];
    total: number;
  }> {
    await connectToDatabase();

    if (query.visibleCategoryIds.length === 0) {
      return { items: [], total: 0 };
    }

    if (
      query.categoryObjectId &&
      !query.visibleCategoryIds.some((id) => id.equals(query.categoryObjectId!))
    ) {
      return { items: [], total: 0 };
    }

    const filter: Record<string, unknown> = {
      status: "published",
      category: query.categoryObjectId ?? { $in: query.visibleCategoryIds },
    };

    if (query.search?.trim()) {
      const pattern = new RegExp(escapeRegex(query.search.trim()), "i");
      filter.$or = [
        { name: pattern },
        { description: pattern },
        { "colors.name": pattern },
      ];
    }

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      ProductModel.find(filter)
        .populate("category", "publicId name slug isVisible")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .exec(),
      ProductModel.countDocuments(filter).exec(),
    ]);

    return { items, total };
  },

  async findByPublicId(publicId: string): Promise<ProductDocument | null> {
    await connectToDatabase();
    return ProductModel.findOne({ publicId })
      .populate("category", "publicId name slug isVisible")
      .exec();
  },

  async findBySlug(slug: string): Promise<ProductDocument | null> {
    await connectToDatabase();
    return ProductModel.findOne({ slug: slug.toLowerCase().trim() })
      .populate("category", "publicId name slug isVisible")
      .exec();
  },

  async findPublicBySlug(
    slug: string,
    visibleCategoryIds: Types.ObjectId[]
  ): Promise<ProductDocument | null> {
    await connectToDatabase();
    if (visibleCategoryIds.length === 0) {
      return null;
    }
    return ProductModel.findOne({
      slug: slug.toLowerCase().trim(),
      status: "published",
      category: { $in: visibleCategoryIds },
    })
      .populate("category", "publicId name slug isVisible")
      .exec();
  },

  async countByCategoryObjectId(categoryObjectId: Types.ObjectId): Promise<number> {
    await connectToDatabase();
    return ProductModel.countDocuments({ category: categoryObjectId }).exec();
  },

  async countGroupedByCategory(): Promise<Map<string, number>> {
    await connectToDatabase();
    const rows = await ProductModel.aggregate<{
      _id: Types.ObjectId;
      count: number;
    }>([
      {
        $group: {
          _id: "$category",
          count: { $sum: 1 },
        },
      },
    ]).exec();

    const map = new Map<string, number>();
    for (const row of rows) {
      if (row._id) {
        map.set(String(row._id), row.count);
      }
    }
    return map;
  },

  async countVisiblePublicProducts(
    visibleCategoryIds: Types.ObjectId[]
  ): Promise<number> {
    await connectToDatabase();
    if (visibleCategoryIds.length === 0) return 0;
    return ProductModel.countDocuments({
      status: "published",
      category: { $in: visibleCategoryIds },
    }).exec();
  },

  async getAdminOverviewData(visibleCategoryIds: Types.ObjectId[]): Promise<{
    totalProducts: number;
    publishedCount: number;
    draftCount: number;
    publiclyVisibleCount: number;
    recentProducts: ProductDocument[];
  }> {
    await connectToDatabase();

    const [statusCounts, publiclyVisibleCount, recentProducts] =
      await Promise.all([
        ProductModel.aggregate<{ _id: string; count: number }>([
          { $group: { _id: "$status", count: { $sum: 1 } } },
        ]).exec(),
        visibleCategoryIds.length > 0
          ? ProductModel.countDocuments({
              status: "published",
              category: { $in: visibleCategoryIds },
            }).exec()
          : Promise.resolve(0),
        ProductModel.find({})
          .populate("category", "publicId name slug isVisible")
          .sort({ createdAt: -1 })
          .limit(5)
          .exec(),
      ]);

    let publishedCount = 0;
    let draftCount = 0;
    for (const row of statusCounts) {
      if (row._id === "published") publishedCount = row.count;
      if (row._id === "draft") draftCount = row.count;
    }

    return {
      totalProducts: publishedCount + draftCount,
      publishedCount,
      draftCount,
      publiclyVisibleCount,
      recentProducts,
    };
  },

  async isImageReferencedByOtherProduct(
    imagePublicId: string,
    excludeProductPublicId?: string
  ): Promise<boolean> {
    await connectToDatabase();
    const filter: Record<string, unknown> = {
      "images.publicId": imagePublicId,
    };
    if (excludeProductPublicId) {
      filter.publicId = { $ne: excludeProductPublicId };
    }
    const count = await ProductModel.countDocuments(filter).exec();
    return count > 0;
  },

  async create(data: CreateProductRecord): Promise<ProductDocument> {
    await connectToDatabase();
    const created = await ProductModel.create(data);
    await created.populate("category", "publicId name slug isVisible");
    return created;
  },

  async updateByPublicId(
    publicId: string,
    updates: UpdateProductRecord
  ): Promise<ProductDocument | null> {
    await connectToDatabase();
    const setFields: Record<string, unknown> = {};
    const unsetFields: Record<string, 1> = {};

    if (updates.name !== undefined) setFields.name = updates.name;
    if (updates.slug !== undefined) setFields.slug = updates.slug;
    if (updates.category !== undefined) setFields.category = updates.category;
    if (updates.pairPrice !== undefined) setFields.pairPrice = updates.pairPrice;
    if (updates.dozenDealEnabled !== undefined) {
      setFields.dozenDealEnabled = updates.dozenDealEnabled;
    }
    if (updates.dozenDealPrice !== undefined) {
      if (updates.dozenDealPrice === null) {
        unsetFields.dozenDealPrice = 1;
      } else {
        setFields.dozenDealPrice = updates.dozenDealPrice;
      }
    }
    if (updates.status !== undefined) setFields.status = updates.status;
    if (updates.colors !== undefined) setFields.colors = updates.colors;
    if (updates.sizes !== undefined) setFields.sizes = updates.sizes;
    if (updates.images !== undefined) setFields.images = updates.images;
    if (updates.description !== undefined) {
      if (updates.description.trim() === "") {
        unsetFields.description = 1;
      } else {
        setFields.description = updates.description;
      }
    }

    const updateQuery: Record<string, unknown> = {};
    if (Object.keys(setFields).length > 0) updateQuery.$set = setFields;
    if (Object.keys(unsetFields).length > 0) updateQuery.$unset = unsetFields;

    return ProductModel.findOneAndUpdate({ publicId }, updateQuery, {
      new: true,
      runValidators: true,
    })
      .populate("category", "publicId name slug isVisible")
      .exec();
  },

  async deleteByPublicId(publicId: string): Promise<ProductDocument | null> {
    await connectToDatabase();
    return ProductModel.findOneAndDelete({ publicId }).exec();
  },
};
