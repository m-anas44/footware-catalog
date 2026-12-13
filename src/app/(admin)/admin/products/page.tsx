"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Edit,
  Eye,
  MoreHorizontal,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminCatalog } from "@/features/admin/components/admin-catalog-provider";
import { productApi } from "@/features/products/api/product-api";
import { ApiClientError } from "@/lib/api/axios";
import { formatCurrency } from "@/lib/colors";
import type { PaginationMeta, Product } from "@/types";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;

const SORT_LABELS: Record<string, string> = {
  "createdAt:desc": "Newest first",
  "createdAt:asc": "Oldest first",
  "name:asc": "Name (A–Z)",
  "name:desc": "Name (Z–A)",
};

const STATUS_LABELS: Record<string, string> = {
  all: "All Statuses",
  published: "Published",
  draft: "Draft",
};

interface ProductsFetchState {
  loadedKey: string | null;
  products: Product[];
  pagination: PaginationMeta;
  loadError: string | null;
}

export default function AdminProductsPage() {
  const {
    categories,
    getCategoryByPublicId,
    toggleProductStatus,
    deleteProduct,
  } = useAdminCatalog();

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortOption, setSortOption] = useState("createdAt:desc");
  const [page, setPage] = useState(1);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [fetchState, setFetchState] = useState<ProductsFetchState>({
    loadedKey: null,
    products: [],
    pagination: {
      page: 1,
      limit: PAGE_SIZE,
      total: 0,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    },
    loadError: null,
  });

  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const queryKey = `${page}|${debouncedSearch}|${categoryFilter}|${statusFilter}|${sortOption}|${reloadNonce}`;

  useEffect(() => {
    let active = true;
    const [sortBy, sortOrder] = sortOption.split(":") as [
      "createdAt" | "updatedAt" | "name",
      "asc" | "desc",
    ];

    productApi
      .listAdminProducts({
        page,
        limit: PAGE_SIZE,
        search: debouncedSearch || undefined,
        categoryId: categoryFilter !== "all" ? categoryFilter : undefined,
        status:
          statusFilter === "published" || statusFilter === "draft"
            ? statusFilter
            : undefined,
        sortBy,
        sortOrder,
      })
      .then((result) => {
        if (!active) return;
        setFetchState((prev) => ({
          loadedKey: queryKey,
          products: result.products,
          pagination: result.pagination ?? prev.pagination,
          loadError: null,
        }));
      })
      .catch((error) => {
        if (!active) return;
        const message =
          error instanceof ApiClientError
            ? error.message
            : "Failed to load products.";
        setFetchState((prev) => ({
          ...prev,
          loadedKey: queryKey,
          loadError: message,
        }));
      });

    return () => {
      active = false;
    };
  }, [
    queryKey,
    page,
    debouncedSearch,
    categoryFilter,
    statusFilter,
    sortOption,
  ]);

  const isLoading = fetchState.loadedKey !== queryKey;
  const { products, pagination, loadError } = fetchState;

  const selectedCategoryLabel =
    categoryFilter === "all"
      ? "All Categories"
      : (getCategoryByPublicId(categoryFilter)?.name ?? "All Categories");

  const handleToggleStatus = async (product: Product) => {
    try {
      const updated = await toggleProductStatus(product);
      setFetchState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.publicId === updated.publicId ? updated : p
        ),
      }));
      toast.success(`"${updated.name}" marked as ${updated.status}.`);
    } catch (error) {
      toast.error(
        error instanceof ApiClientError
          ? error.message
          : "Failed to update status."
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!productToDelete) return;
    setIsDeleting(true);
    try {
      await deleteProduct(productToDelete.publicId);
      toast.success(`Deleted "${productToDelete.name}".`);
      setProductToDelete(null);
      setReloadNonce((n) => n + 1);
    } catch (error) {
      toast.error(
        error instanceof ApiClientError
          ? error.message
          : "Failed to delete product."
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const resetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setCategoryFilter("all");
    setStatusFilter("all");
    setSortOption("createdAt:desc");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Products</h1>
          <p className="text-sm text-muted-foreground">
            {pagination.total}{" "}
            {pagination.total === 1 ? "product" : "products"} matching current
            filters.
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className={buttonVariants({ variant: "default", size: "default" })}
        >
          <Plus className="size-4" />
          New Product
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search products by name, color, or slug..."
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={categoryFilter}
            onValueChange={(val) => {
              if (val) {
                setCategoryFilter(val);
                setPage(1);
              }
            }}
          >
            <SelectTrigger className="w-44">
              <SelectValue placeholder="All Categories">
                {selectedCategoryLabel}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.publicId} value={cat.publicId}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={statusFilter}
            onValueChange={(val) => {
              if (val) {
                setStatusFilter(val);
                setPage(1);
              }
            }}
          >
            <SelectTrigger className="w-36">
              <SelectValue placeholder="All Statuses">
                {STATUS_LABELS[statusFilter] ?? "All Statuses"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={sortOption}
            onValueChange={(val) => {
              if (val) {
                setSortOption(val);
                setPage(1);
              }
            }}
          >
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Sort by">
                {SORT_LABELS[sortOption] ?? "Newest first"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="createdAt:desc">Newest first</SelectItem>
              <SelectItem value="createdAt:asc">Oldest first</SelectItem>
              <SelectItem value="name:asc">Name (A–Z)</SelectItem>
              <SelectItem value="name:desc">Name (Z–A)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3 rounded-xl border border-border bg-background p-4">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton key={idx} className="h-14 w-full" />
          ))}
        </div>
      ) : loadError ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-center">
          <p className="text-sm font-medium text-foreground">{loadError}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="mt-4"
          >
            Retry
          </Button>
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-background p-12 text-center">
          <p className="text-sm font-medium text-foreground">
            No products match your filters
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Try clearing your search or create a new footwear product.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={resetFilters}
          >
            Reset Filters
          </Button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-xl border border-border bg-background md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Pricing</th>
                  <th className="px-4 py-3">Colors / Sizes</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {products.map((product) => {
                  const category =
                    getCategoryByPublicId(product.categoryPublicId) ??
                    product.category;
                  const primaryImage =
                    product.images.find((i) => i.isPrimary) ??
                    product.images[0];
                  return (
                    <tr
                      key={product.publicId}
                      className="transition-colors hover:bg-muted/20"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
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
                            <Link
                              href={`/admin/products/${product.publicId}/edit`}
                              className="block truncate font-medium text-foreground hover:underline"
                            >
                              {product.name}
                            </Link>
                            <span className="text-xs text-muted-foreground">
                              {product.images.length}{" "}
                              {product.images.length === 1 ? "image" : "images"}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="flex items-center gap-1.5">
                          <span>{category?.name ?? "Uncategorized"}</span>
                          {category && !category.isVisible && (
                            <Badge variant="outline" className="text-[10px]">
                              Hidden
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-medium text-foreground">
                          {formatCurrency(product.pairPrice)} / pair
                        </div>
                        {product.dozenDealEnabled &&
                          product.dozenDealPrice !== undefined && (
                            <div className="text-muted-foreground">
                              12 pairs: {formatCurrency(product.dozenDealPrice)}
                            </div>
                          )}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {product.colors.length} colors · {product.sizes.length}{" "}
                        sizes
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            product.status === "published"
                              ? "default"
                              : "secondary"
                          }
                          className="capitalize"
                        >
                          {product.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Actions for ${product.name}`}
                              />
                            }
                          >
                            <MoreHorizontal className="size-4" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              render={
                                <Link
                                  href={`/admin/products/${product.publicId}/edit`}
                                />
                              }
                            >
                              <Edit className="size-4" />
                              Edit Product
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => void handleToggleStatus(product)}
                            >
                              <Eye className="size-4" />
                              {product.status === "published"
                                ? "Move to Draft"
                                : "Publish"}
                            </DropdownMenuItem>
                            {product.status === "published" &&
                              category?.isVisible && (
                                <DropdownMenuItem
                                  render={
                                    <Link href={`/products/${product.slug}`} />
                                  }
                                >
                                  <Eye className="size-4" />
                                  View in Catalog
                                </DropdownMenuItem>
                              )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              variant="destructive"
                              onClick={() => setProductToDelete(product)}
                            >
                              <Trash2 className="size-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="space-y-3 md:hidden">
            {products.map((product) => {
              const category =
                getCategoryByPublicId(product.categoryPublicId) ??
                product.category;
              const primaryImage =
                product.images.find((i) => i.isPrimary) ?? product.images[0];
              return (
                <div
                  key={product.publicId}
                  className="rounded-xl border border-border bg-background p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-border bg-[#F5F4F1]">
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
                      <div className="min-w-0 space-y-1">
                        <p className="truncate text-sm font-medium">
                          {product.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {category?.name ?? "Uncategorized"} ·{" "}
                          {formatCurrency(product.pairPrice)} / pair
                        </p>
                        {product.dozenDealEnabled &&
                          product.dozenDealPrice !== undefined && (
                            <p className="text-xs text-muted-foreground">
                              12 pairs: {formatCurrency(product.dozenDealPrice)}
                            </p>
                          )}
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
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => void handleToggleStatus(product)}
                    >
                      {product.status === "published" ? "Set Draft" : "Publish"}
                    </Button>
                    <Link
                      href={`/admin/products/${product.publicId}/edit`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "xs" })
                      )}
                    >
                      Edit
                    </Link>
                    <Button
                      variant="destructive"
                      size="xs"
                      onClick={() => setProductToDelete(product)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex flex-col items-center justify-between gap-3 pt-2 sm:flex-row">
              <p className="text-xs text-muted-foreground">
                Page {pagination.page} of {pagination.totalPages} (
                {pagination.total} total)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="size-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!pagination.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <AlertDialog
        open={Boolean(productToDelete)}
        onOpenChange={(open) =>
          !open && !isDeleting && setProductToDelete(null)
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete product?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete &ldquo;
              {productToDelete?.name}&rdquo;? Any unshared images will also be
              removed from media storage.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting}
              onClick={() => void handleConfirmDelete()}
            >
              {isDeleting ? "Deleting..." : "Delete Product"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
