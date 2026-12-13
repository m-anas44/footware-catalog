"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductCard } from "@/features/products/components/product-card";
import { usePublicCatalog } from "@/features/products/components/public-catalog-provider";
import { cn } from "@/lib/utils";

export default function HomePage() {
  const {
    visibleCategories,
    publicProducts,
    isLoading,
    getCategoryByPublicId,
  } = usePublicCatalog();

  const featuredProducts = publicProducts.slice(0, 8);

  return (
    <div className="space-y-16 pb-16">
      {/* Editorial Hero */}
      <section className="border-b border-border/70 bg-muted/25">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-4 py-14 sm:px-6 sm:py-20 md:flex-row md:items-end lg:px-8">
          <div className="max-w-2xl space-y-4">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-muted-foreground uppercase">
              A Collection · Footwear Catalog
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-5xl sm:leading-[1.1]">
              Everyday footwear, crafted for comfort.
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Browse our latest sneakers, loafers, boots, and sandals with clear
              pair and 12-pair bundle pricing.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <Link
              href="/products"
              className={cn(
                buttonVariants({ variant: "default", size: "lg" }),
                "px-6"
              )}
            >
              Browse All Footwear
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-16 px-4 sm:px-6 lg:px-8">
        {/* Categories Strip */}
        <section className="space-y-5">
          <div className="flex items-end justify-between border-b border-border/60 pb-3">
            <div>
              <p className="text-[11px] font-medium tracking-widest text-muted-foreground uppercase">
                Collections
              </p>
              <h2 className="mt-0.5 text-xl font-semibold tracking-tight">
                Shop by Category
              </h2>
            </div>
            <Link
              href="/products"
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              View all
            </Link>
          </div>
          {isLoading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={idx} className="h-32 rounded-xl" />
              ))}
            </div>
          ) : visibleCategories.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No categories are available yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {visibleCategories.map((category) => {
                const count =
                  category.productCount ??
                  publicProducts.filter(
                    (p) => p.categoryPublicId === category.publicId
                  ).length;
                return (
                  <Link
                    key={category.publicId}
                    href={`/categories/${category.slug}`}
                    className="group flex flex-col justify-between rounded-xl border border-border/80 bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/30 hover:shadow-xs"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-semibold tracking-tight text-foreground">
                          {category.name}
                        </h3>
                        <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                      </div>
                      {category.description && (
                        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          {category.description}
                        </p>
                      )}
                    </div>
                    <p className="mt-5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                      {count} {count === 1 ? "product" : "products"}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Featured Footwear */}
        <section className="space-y-6">
          <div className="flex items-end justify-between border-b border-border/60 pb-3">
            <div>
              <p className="text-[11px] font-medium tracking-widest text-muted-foreground uppercase">
                Catalog
              </p>
              <h2 className="mt-0.5 text-xl font-semibold tracking-tight">
                Featured Footwear
              </h2>
            </div>
            <Link
              href="/products"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Search & Filter
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="space-y-3">
                  <Skeleton className="aspect-[4/3] w-full rounded-lg" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-5 w-40" />
                </div>
              ))}
            </div>
          ) : featuredProducts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
              No footwear products are currently available.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {featuredProducts.map((product) => (
                <ProductCard
                  key={product.publicId}
                  product={product}
                  category={getCategoryByPublicId(product.categoryPublicId)}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
