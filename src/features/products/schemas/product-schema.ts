import { z } from "zod";

export const productImageSchema = z
  .object({
    publicId: z.string().trim().min(1, "Image publicId is required."),
    secureUrl: z.string().trim().url("Image secureUrl must be a valid URL."),
    alt: z
      .string()
      .trim()
      .min(1, "Image alt text is required.")
      .max(200, "Image alt text must be under 200 characters."),
    isPrimary: z.boolean(),
  })
  .strict();

export const productColorSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Color name is required.")
      .max(40, "Color name must be under 40 characters."),
    hex: z
      .string()
      .trim()
      .regex(/^#[0-9a-fA-F]{6}$/, "Invalid hex color.")
      .optional(),
  })
  .strict();

export const productSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Product name must be at least 2 characters.")
      .max(100, "Product name must be under 100 characters."),
    slug: z
      .string()
      .trim()
      .min(2, "Slug must be at least 2 characters.")
      .max(100, "Slug must be under 100 characters.")
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Slug must contain only lowercase letters, numbers, and hyphens."
      ),
    categoryPublicId: z
      .string()
      .trim()
      .regex(/^cat_[a-f0-9]{24}$/, "Please select a valid category."),
    description: z
      .string()
      .trim()
      .max(1000, "Description must be under 1000 characters.")
      .optional()
      .or(z.literal("")),
    pairPrice: z.coerce
      .number({ message: "Enter a valid pair price." })
      .positive("Pair price must be greater than 0."),
    dozenDealEnabled: z.boolean().default(false),
    dozenDealPrice: z.coerce
      .number({ message: "Enter a valid 12-pair deal price." })
      .positive("12-pair deal price must be greater than 0.")
      .optional(),
    status: z.enum(["draft", "published"]),
    colors: z
      .array(productColorSchema)
      .min(1, "Add at least one color option.")
      .max(30, "Maximum 30 color options allowed."),
    sizes: z
      .array(z.string().trim().min(1).max(20))
      .min(1, "Add at least one size option.")
      .max(30, "Maximum 30 size options allowed."),
    images: z
      .array(productImageSchema)
      .min(1, "Upload at least one product image.")
      .max(15, "Maximum 15 images allowed per product.")
      .refine(
        (imgs) => imgs.filter((img) => img.isPrimary).length === 1,
        "Exactly one image must be selected as the primary image."
      ),
  })
  .strict();

export const updateProductSchema = productSchema
  .partial()
  .extend({
    dozenDealEnabled: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update.",
  });

export const productPublicIdSchema = z
  .string()
  .trim()
  .regex(/^prod_[a-f0-9]{24}$/, "Invalid product identifier.");

export const slugParamSchema = z
  .string()
  .trim()
  .min(2)
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug format.");

export const adminProductQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  search: z.string().trim().max(100).optional(),
  categoryId: z.string().trim().optional(),
  status: z.enum(["draft", "published"]).optional(),
  sortBy: z.enum(["createdAt", "updatedAt", "name"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const publicProductQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  search: z.string().trim().max(100).optional(),
  categorySlug: z.string().trim().max(60).optional(),
  categoryId: z.string().trim().optional(),
});

export type ProductSchemaInput = z.infer<typeof productSchema>;
export type UpdateProductSchemaInput = z.infer<typeof updateProductSchema>;
