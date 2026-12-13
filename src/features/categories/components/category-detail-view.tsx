"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PublicCatalogBrowser } from "@/features/products/components/public-catalog-browser";
import { usePublicCatalog } from "@/features/products/components/public-catalog-provider";
import { cn } from "@/lib/utils";

export function CategoryDetailView({ slug }: { slug: string }) {
  const { getCategoryBySlug, isLoading } = usePublicCatalog();
  const category = getCategoryBySlug(slug);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        <div className="space-y-3 border-b border-border pb-6">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-80" />
        </div>
        <PublicCatalogBrowser />
      </div>
    );
  }

  if (!category || !category.isVisible) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <p className="text-sm font-medium text-muted-foreground">
          Category Unavailable
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          This category is hidden or does not exist.
        </h1>
        <Link
          href="/products"
          className={cn(buttonVariants({ variant: "default" }), "mt-6")}
        >
          <ArrowLeft className="size-4" />
          Browse All Footwear
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="space-y-2 border-b border-border pb-6">
        <Link
          href="/products"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          All Footwear
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {category.name}
        </h1>
        {category.description && (
          <p className="max-w-2xl text-sm text-muted-foreground">
            {category.description}
          </p>
        )}
      </div>

      <PublicCatalogBrowser lockedCategoryId={category.publicId} />
    </div>
  );
}
