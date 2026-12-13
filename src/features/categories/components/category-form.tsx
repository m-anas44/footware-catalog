"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useAdminCatalog } from "@/features/admin/components/admin-catalog-provider";
import { categorySchema } from "@/features/categories/schemas/category-schema";
import { ApiClientError } from "@/lib/api/axios";
import type { Category } from "@/types";
import { cn, slugify } from "@/lib/utils";

interface CategoryFormProps {
  initialCategory?: Category;
}

type CategoryFormErrors = Partial<
  Record<"name" | "slug" | "description", string>
>;

export function CategoryForm({ initialCategory }: CategoryFormProps) {
  const router = useRouter();
  const { createCategory, updateCategory } = useAdminCatalog();
  const isEditing = Boolean(initialCategory);

  const [name, setName] = useState(initialCategory?.name ?? "");
  const [slug, setSlug] = useState(initialCategory?.slug ?? "");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(
    Boolean(initialCategory)
  );
  const [description, setDescription] = useState(
    initialCategory?.description ?? ""
  );
  const [isVisible, setIsVisible] = useState(
    initialCategory?.isVisible ?? true
  );
  const [errors, setErrors] = useState<CategoryFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugManuallyEdited) {
      setSlug(slugify(value));
    }
    if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsed = categorySchema.safeParse({
      name,
      slug,
      description,
      isVisible,
    });

    if (!parsed.success) {
      const nextErrors: CategoryFormErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof CategoryFormErrors | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);
      toast.error("Please fix the highlighted validation errors.");
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    const payload = {
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description ?? "",
      isVisible: parsed.data.isVisible,
    };

    try {
      if (isEditing && initialCategory) {
        await updateCategory(initialCategory.publicId, payload);
        toast.success(`Updated category "${payload.name}".`);
      } else {
        await createCategory(payload);
        toast.success(`Created category "${payload.name}".`);
      }
      router.push("/admin/categories");
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.fieldErrors) {
          setErrors({
            name: error.fieldErrors.name,
            slug: error.fieldErrors.slug,
            description: error.fieldErrors.description,
          });
        }
        toast.error(error.message);
      } else {
        toast.error("Failed to save category. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-6" noValidate>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Category Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="category-name">Category Name *</Label>
              <Input
                id="category-name"
                value={name}
                disabled={isSubmitting}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Heels & Sandals"
                aria-invalid={Boolean(errors.name)}
              />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="category-slug">URL Slug *</Label>
              <Input
                id="category-slug"
                value={slug}
                disabled={isSubmitting}
                onChange={(e) => {
                  setSlugManuallyEdited(true);
                  setSlug(slugify(e.target.value));
                  if (errors.slug) {
                    setErrors((prev) => ({ ...prev, slug: undefined }));
                  }
                }}
                placeholder="sneakers"
                aria-invalid={Boolean(errors.slug)}
              />
              {errors.slug && (
                <p className="text-xs text-destructive">{errors.slug}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="category-description">
              Description{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </Label>
            <Textarea
              id="category-description"
              value={description}
              disabled={isSubmitting}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary shown on the category page..."
              rows={3}
            />
            {errors.description && (
              <p className="text-xs text-destructive">{errors.description}</p>
            )}
          </div>

          <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/30 p-4">
            <div className="space-y-0.5">
              <Label htmlFor="category-visibility" className="text-sm">
                Public Visibility
              </Label>
              <p className="text-xs text-muted-foreground">
                Hidden categories and all products inside them are excluded from
                the public catalog.
              </p>
            </div>
            <Switch
              id="category-visibility"
              checked={isVisible}
              disabled={isSubmitting}
              onCheckedChange={setIsVisible}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              {isEditing ? "Saving..." : "Creating..."}
            </>
          ) : isEditing ? (
            "Save Category"
          ) : (
            "Create Category"
          )}
        </Button>
        <Link
          href="/admin/categories"
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
