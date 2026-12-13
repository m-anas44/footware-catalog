import type { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import {
  CategoryModel,
  type CategoryDocument,
} from "@/server/models/category.model";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export interface CreateCategoryRecord {
  publicId: string;
  name: string;
  slug: string;
  description?: string;
  isVisible: boolean;
}

export interface UpdateCategoryRecord {
  name?: string;
  slug?: string;
  description?: string;
  isVisible?: boolean;
}

export const categoryRepository = {
  async findAll(options?: {
    onlyVisible?: boolean;
    search?: string;
  }): Promise<CategoryDocument[]> {
    await connectToDatabase();
    const filter: Record<string, unknown> = {};

    if (options?.onlyVisible) {
      filter.isVisible = true;
    }

    if (options?.search?.trim()) {
      const pattern = new RegExp(escapeRegex(options.search.trim()), "i");
      filter.$or = [{ name: pattern }, { slug: pattern }];
    }

    return CategoryModel.find(filter).sort({ createdAt: 1 }).exec();
  },

  async findByPublicId(publicId: string): Promise<CategoryDocument | null> {
    await connectToDatabase();
    return CategoryModel.findOne({ publicId }).exec();
  },

  async findBySlug(slug: string): Promise<CategoryDocument | null> {
    await connectToDatabase();
    return CategoryModel.findOne({ slug: slug.toLowerCase().trim() }).exec();
  },

  async findVisibleByIds(): Promise<Types.ObjectId[]> {
    await connectToDatabase();
    const docs = await CategoryModel.find({ isVisible: true })
      .select("_id")
      .lean()
      .exec();
    return docs.map((d) => d._id as Types.ObjectId);
  },

  async create(data: CreateCategoryRecord): Promise<CategoryDocument> {
    await connectToDatabase();
    return CategoryModel.create(data);
  },

  async updateByPublicId(
    publicId: string,
    updates: UpdateCategoryRecord
  ): Promise<CategoryDocument | null> {
    await connectToDatabase();
    const setFields: Record<string, unknown> = {};
    const unsetFields: Record<string, 1> = {};

    if (updates.name !== undefined) setFields.name = updates.name;
    if (updates.slug !== undefined) setFields.slug = updates.slug;
    if (updates.isVisible !== undefined) setFields.isVisible = updates.isVisible;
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

    return CategoryModel.findOneAndUpdate({ publicId }, updateQuery, {
      new: true,
      runValidators: true,
    }).exec();
  },

  async deleteByPublicId(publicId: string): Promise<CategoryDocument | null> {
    await connectToDatabase();
    return CategoryModel.findOneAndDelete({ publicId }).exec();
  },
};
