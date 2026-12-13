import { z } from "zod";

export const categorySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Category name must be at least 2 characters.")
      .max(60, "Category name must be under 60 characters."),
    slug: z
      .string()
      .trim()
      .min(2, "Slug must be at least 2 characters.")
      .max(60, "Slug must be under 60 characters.")
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Slug must contain only lowercase letters, numbers, and hyphens."
      ),
    description: z
      .string()
      .trim()
      .max(300, "Description must be under 300 characters.")
      .optional()
      .or(z.literal("")),
    isVisible: z.boolean(),
  })
  .strict();

export const updateCategorySchema = categorySchema
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update.",
  });

export const categoryPublicIdSchema = z
  .string()
  .trim()
  .regex(/^cat_[a-f0-9]{24}$/, "Invalid category identifier.");

export type CategorySchemaInput = z.infer<typeof categorySchema>;
export type UpdateCategorySchemaInput = z.infer<typeof updateCategorySchema>;
