
"use client";

import React, { useMemo, useState } from "react";
import { Search, X, SlidersHorizontal, RotateCcw } from "lucide-react";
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
      const matchesColor = product.colors.some((color) =>
        color.name.toLowerCase().includes(query)
      );
      const matchesCategory = category?.name.toLowerCase().includes(query);

      return (
        matchesName ||
        matchesDescription ||
        matchesColor ||
        matchesCategory
      );
    });
  }, [
    publicProducts,
    activeCategoryId,
    searchQuery,
    getCategoryByPublicId,
  ]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    (!lockedCategoryId && activeCategoryId !== "all");

  const resetFilters = () => {
    setSearchQuery("");

    if (!lockedCategoryId) {
      setSelectedCategoryId("all");
    }
  };

  const getCategoryCount = (categoryId: string) =>
    publicProducts.filter(
      (product) => product.categoryPublicId === categoryId
    ).length;

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="flex flex-col gap-4 rounded-sm border border-[#e8e3da] bg-white p-5 sm:flex-row">
          <Skeleton className="h-11 w-full bg-[#eeeae3] sm:max-w-sm" />
          <Skeleton className="h-10 w-full bg-[#eeeae3]" />
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="space-y-3">
              <Skeleton className="aspect-[4/5] rounded-none bg-[#eeeae3]" />
              <Skeleton className="h-3 w-20 bg-[#eeeae3]" />
              <Skeleton className="h-5 w-36 bg-[#eeeae3]" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="border border-[#e8d4d0] bg-[#fcf7f5] px-6 py-16 text-center">
        <p className="font-serif text-2xl text-[#514638]">
          We couldn't load the collection.
        </p>
        <p className="mt-2 text-sm text-[#8b8377]">{error}</p>
        <Button
          variant="outline"
          onClick={() => void refresh()}
          className="mt-6 h-11 rounded-none border-[#d9d2c5] bg-white px-6 text-xs uppercase"
        >
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-9">
      {/* Search and filters */}
      <section className="border border-[#e8e3da] bg-white p-4 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center bg-[#f0ede6]">
              <SlidersHorizontal className="size-4 text-[#8c7658]" />
            </div>

            <div>
              <h2 className="font-serif text-xl text-[#302b24]">
                Find your style
              </h2>
              <p className="mt-0.5 text-xs text-[#92897c]">
                Explore and refine the collection.
              </p>
            </div>
          </div>

          <div className="relative w-full lg:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-[#9b907f]" />

            <Input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search styles, colours..."
              aria-label="Search footwear"
              className="h-12 rounded-none border-[#e8e3da] bg-[#faf9f6] pr-10 pl-11 text-sm shadow-none placeholder:text-[#a39a8d] focus-visible:border-[#ad9470] focus-visible:ring-0"
            />

            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-3 -translate-y-1/2 p-1 text-[#92897c] transition-colors hover:text-[#302b24]"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>

        {!lockedCategoryId && visibleCategories.length > 0 && (
          <div className="mt-6 border-t border-[#eeeae3] pt-5">
            <p className="mb-3 text-[10px] font-semibold tracking-[0.18em] text-[#92897c] uppercase">
              Browse categories
            </p>

            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategoryId("all")}
                aria-pressed={activeCategoryId === "all"}
                className={cn(
                  "shrink-0 border px-4 py-2.5 text-xs font-medium transition-colors",
                  activeCategoryId === "all"
                    ? "border-[#302b24] bg-[#302b24] text-white"
                    : "border-[#e8e3da] bg-white text-[#71695e] hover:border-[#ad9470] hover:text-[#302b24]"
                )}
              >
                All designs
                <span className="ml-2 opacity-65">
                  {publicProducts.length}
                </span>
              </button>

              {visibleCategories.map((category) => {
                const count = getCategoryCount(category.publicId);
                const isSelected =
                  activeCategoryId === category.publicId;

                return (
                  <button
                    key={category.publicId}
                    type="button"
                    onClick={() =>
                      setSelectedCategoryId(category.publicId)
                    }
                    aria-pressed={isSelected}
                    className={cn(
                      "shrink-0 border px-4 py-2.5 text-xs font-medium transition-colors",
                      isSelected
                        ? "border-[#302b24] bg-[#302b24] text-white"
                        : "border-[#e8e3da] bg-white text-[#71695e] hover:border-[#ad9470] hover:text-[#302b24]"
                    )}
                  >
                    {category.name}
                    <span className="ml-2 opacity-65">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Results header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e8e3da] pb-4">
        <div>
          <p className="text-xs text-[#92897c]">
            Showing{" "}
            <span className="font-semibold text-[#302b24]">
              {filteredProducts.length}
            </span>{" "}
            {filteredProducts.length === 1 ? "design" : "designs"}
          </p>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#8c7658] transition-colors hover:text-[#302b24]"
          >
            <RotateCcw className="size-3.5" />
            Clear filters
          </button>
        )}
      </div>

      {/* Products */}
      {filteredProducts.length === 0 ? (
        <div className="border border-dashed border-[#ded8ce] bg-white px-6 py-20 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#f0ede6]">
            <Search className="size-5 text-[#9b7952]" />
          </div>

          <h3 className="mt-5 font-serif text-2xl text-[#302b24]">
            No matching designs
          </h3>

          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#92897c]">
            We couldn't find anything matching your search. Try another
            keyword or explore a different category.
          </p>

          {hasActiveFilters && (
            <Button
              variant="outline"
              onClick={resetFilters}
              className="mt-6 h-11 rounded-none border-[#d9d2c5] bg-white px-6 text-xs uppercase"
            >
              Clear filters
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-4">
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
