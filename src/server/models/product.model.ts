import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";
import type { CategoryDocument } from "@/server/models/category.model";

export interface ProductColorSubdoc {
  name: string;
  hex?: string;
}

export interface ProductImageSubdoc {
  publicId: string;
  secureUrl: string;
  alt: string;
  isPrimary: boolean;
}

export interface ProductDocument extends Document {
  publicId: string;
  name: string;
  slug: string;
  category: Types.ObjectId | CategoryDocument;
  description?: string;
  pairPrice: number;
  dozenDealEnabled: boolean;
  dozenDealPrice?: number;
  status: "draft" | "published";
  colors: ProductColorSubdoc[];
  sizes: string[];
  images: ProductImageSubdoc[];
  createdAt: Date;
  updatedAt: Date;
}

const productColorSchema = new Schema<ProductColorSubdoc>(
  {
    name: { type: String, required: true, trim: true, maxlength: 40 },
    hex: { type: String, trim: true, match: /^#[0-9a-fA-F]{6}$/ },
  },
  { _id: false }
);

const productImageSchema = new Schema<ProductImageSubdoc>(
  {
    publicId: { type: String, required: true, trim: true },
    secureUrl: { type: String, required: true, trim: true },
    alt: { type: String, required: true, trim: true, maxlength: 200 },
    isPrimary: { type: Boolean, required: true, default: false },
  },
  { _id: false }
);

const productSchema = new Schema<ProductDocument>(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      index: true,
      lowercase: true,
      trim: true,
      maxlength: 100,
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    pairPrice: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    dozenDealEnabled: {
      type: Boolean,
      required: true,
      default: false,
    },
    dozenDealPrice: {
      type: Number,
      min: 0,
    },
    status: {
      type: String,
      enum: ["draft", "published"],
      default: "draft",
      required: true,
      index: true,
    },
    colors: {
      type: [productColorSchema],
      required: true,
      validate: {
        validator: (val: ProductColorSubdoc[]) => Array.isArray(val) && val.length >= 1,
        message: "At least one color is required.",
      },
    },
    sizes: {
      type: [String],
      required: true,
      validate: {
        validator: (val: string[]) => Array.isArray(val) && val.length >= 1,
        message: "At least one size is required.",
      },
    },
    images: {
      type: [productImageSchema],
      required: true,
      validate: {
        validator: (val: ProductImageSubdoc[]) =>
          Array.isArray(val) &&
          val.length >= 1 &&
          val.filter((img) => img.isPrimary).length === 1,
        message: "At least one image with exactly one primary image is required.",
      },
    },
  },
  {
    timestamps: true,
    collection: "products",
  }
);

productSchema.index({ status: 1, category: 1, createdAt: -1 });
productSchema.index({ name: 1 });
productSchema.index({ "images.publicId": 1 });

export const ProductModel: Model<ProductDocument> =
  mongoose.models.Product ||
  mongoose.model<ProductDocument>("Product", productSchema);
