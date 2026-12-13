"use client";

import React, { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductCard } from "@/features/products/components/product-card";
import { usePublicCatalog } from "@/features/products/components/public-catalog-provider";
import { cn } from "@/lib/utils";

interface PublicCatalogBrowserProps {
  lockedCategoryId?: string;
  initialCategoryId?: string;
}

export function PublicCatalogBrowser({
  lockedCategoryId,
  initialCategoryId = "all",
}: PublicCatalogBrowserProps) {
  const {
    publicProducts,
    visibleCategories,
    isLoading,
    error,
    refresh,
    getCategoryByPublicId,
  } = usePublicCatalog();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    lockedCategoryId ?? initialCategoryId
  );

  const activeCategoryId = lockedCategoryId ?? selectedCategoryId;

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return publicProducts.filter((product) => {
      if (
        activeCategoryId !== "all" &&
        product.categoryPublicId !== activeCategoryId
      ) {
        return false;
      }
      if (!query) return true;

      const category = getCategoryByPublicId(product.categoryPublicId);
      const matchesName = product.name.toLowerCase().includes(query);
      const matchesDescription = product.description
        ?.toLowerCase()
        .includes(query);
      const matchesColor = product.colors.some((c) =>
        c.name.toLowerCase().includes(query)
      );
      const matchesCategory = category?.name.toLowerCase().includes(query);

      return (
        matchesName || matchesDescription || matchesColor || matchesCategory
      );
    });
  }, [publicProducts, activeCategoryId, searchQuery, getCategoryByPublicId]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    (!lockedCategoryId && activeCategoryId !== "all");

  const resetFilters = () => {
    setSearchQuery("");
    if (!lockedCategoryId) {
      setSelectedCategoryId("all");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <Skeleton className="h-10 w-full md:max-w-sm" />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-20 rounded-full" />
            <Skeleton className="h-8 w-24 rounded-full" />
            <Skeleton className="h-8 w-24 rounded-full" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="space-y-3">
              <Skeleton className="aspect-[4/3] w-full rounded-lg" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-5 w-44" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-6 py-12 text-center">
        <p className="text-sm font-medium text-foreground">{error}</p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void refresh()}
          className="mt-4"
        >
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search footwear, colors, or styles..."
            aria-label="Search footwear"
            className="h-10 pr-9 pl-9"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {!lockedCategoryId && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
            <button
              type="button"
              onClick={() => setSelectedCategoryId("all")}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                activeCategoryId === "all"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
              )}
            >
              All ({publicProducts.length})
            </button>
            {visibleCategories.map((category) => {
              const count = publicProducts.filter(
                (p) => p.categoryPublicId === category.publicId
              ).length;
              const isSelected = activeCategoryId === category.publicId;
              return (
                <button
                  key={category.publicId}
                  type="button"
                  onClick={() => setSelectedCategoryId(category.publicId)}
                  className={cn(
                    "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                  )}
                >
                  {category.name} ({count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          Showing {filteredProducts.length}{" "}
          {filteredProducts.length === 1 ? "product" : "products"}
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="font-medium text-foreground underline underline-offset-4 hover:opacity-80"
          >
            Reset filters
          </button>
        )}
      </div>

      {filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-6 py-16 text-center">
          <p className="text-base font-medium text-foreground">
            No matching footwear found
          </p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Try adjusting your search keywords or clearing the active category
            filter.
          </p>
          {hasActiveFilters && (
            <Button
              variant="outline"
              size="sm"
              onClick={resetFilters}
              className="mt-5"
            >
              Clear all filters
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.publicId}
              product={product}
              category={getCategoryByPublicId(product.categoryPublicId)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
