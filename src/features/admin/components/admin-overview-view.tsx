"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Eye,
  EyeOff,
  FolderTree,
  Package,
  Plus,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminCatalog } from "@/features/admin/components/admin-catalog-provider";
import { productApi } from "@/features/products/api/product-api";
import { formatCurrency } from "@/lib/colors";
import type { AdminOverviewStatsDTO } from "@/types/api";
import type { Product } from "@/types";
import { cn } from "@/lib/utils";

export function AdminOverviewView() {
  const { categories, isCategoriesLoading, getCategoryByPublicId } =
    useAdminCatalog();

  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [stats, setStats] = useState<AdminOverviewStatsDTO>({
    totalProducts: 0,
    publishedCount: 0,
    draftCount: 0,
    publiclyVisibleCount: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    productApi
      .getAdminOverview()
      .then((overview) => {
        if (!active) return;
        setRecentProducts(overview.recentProducts);
        setStats(overview.stats);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const visibleCatCount = categories.filter((c) => c.isVisible).length;
  const hiddenCatCount = categories.length - visibleCatCount;

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
          <p className="text-sm text-muted-foreground">
            Manage footwear products, pricing, images, and category visibility.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/categories/new"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <Plus className="size-4" />
            New Category
          </Link>
          <Link
            href="/admin/products/new"
            className={buttonVariants({ variant: "default", size: "sm" })}
          >
            <Plus className="size-4" />
            New Product
          </Link>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total Products
            </CardTitle>
            <Package className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-semibold">
                  {stats.totalProducts}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {stats.publishedCount} published · {stats.draftCount} draft
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Publicly Visible
            </CardTitle>
            <Eye className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-semibold">
                  {stats.publiclyVisibleCount}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Published in visible categories
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Categories
            </CardTitle>
            <FolderTree className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isCategoriesLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-semibold">
                  {categories.length}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {visibleCatCount} visible · {hiddenCatCount} hidden
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Hidden Categories
            </CardTitle>
            <EyeOff className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isCategoriesLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-semibold">{hiddenCatCount}</div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Products excluded from storefront
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Products & Categories */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base font-semibold">
              Recent Products
            </CardTitle>
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              Manage all
              <ArrowRight className="size-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {isLoading ? (
              <div className="space-y-3 p-6">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : recentProducts.length === 0 ? (
              <div className="px-6 py-10 text-center text-xs text-muted-foreground">
                No products created yet.
              </div>
            ) : (
              recentProducts.map((product) => {
                const primaryImage =
                  product.images.find((i) => i.isPrimary) ?? product.images[0];
                const category =
                  getCategoryByPublicId(product.categoryPublicId) ??
                  product.category;
                return (
                  <Link
                    key={product.publicId}
                    href={`/admin/products/${product.publicId}/edit`}
                    className="flex items-center justify-between gap-4 px-6 py-3.5 transition-colors hover:bg-muted/40"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="relative size-11 shrink-0 overflow-hidden rounded-md border border-border bg-[#F5F4F1]">
                        {primaryImage && (
                          <Image
                            src={primaryImage.secureUrl}
                            alt={product.name}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {product.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {category?.name ?? "Uncategorized"} ·{" "}
                          {formatCurrency(product.pairPrice)} / pair
                        </p>
                      </div>
                    </div>
                    <Badge
                      variant={
                        product.status === "published" ? "default" : "secondary"
                      }
                      className="shrink-0 capitalize"
                    >
                      {product.status}
                    </Badge>
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base font-semibold">
              Category Visibility
            </CardTitle>
            <Link
              href="/admin/categories"
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              Manage all
              <ArrowRight className="size-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {isCategoriesLoading ? (
              <div className="space-y-3 p-6">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : categories.length === 0 ? (
              <div className="px-6 py-10 text-center text-xs text-muted-foreground">
                No categories created yet.
              </div>
            ) : (
              categories.map((category) => {
                const count = category.productCount ?? 0;
                return (
                  <Link
                    key={category.publicId}
                    href={`/admin/categories/${category.publicId}/edit`}
                    className="flex items-center justify-between gap-3 px-6 py-3.5 transition-colors hover:bg-muted/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {category.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {count} {count === 1 ? "product" : "products"}
                      </p>
                    </div>
                    <Badge
                      variant={category.isVisible ? "outline" : "secondary"}
                      className={cn(
                        "shrink-0",
                        category.isVisible
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                          : ""
                      )}
                    >
                      {category.isVisible ? "Visible" : "Hidden"}
                    </Badge>
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
