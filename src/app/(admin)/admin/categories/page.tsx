"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Edit, Plus, Search, Trash2 } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useAdminCatalog } from "@/features/admin/components/admin-catalog-provider";
import { ApiClientError } from "@/lib/api/axios";
import type { Category } from "@/types";
import { cn } from "@/lib/utils";

export default function AdminCategoriesPage() {
  const {
    categories,
    isCategoriesLoading,
    categoriesError,
    refreshCategories,
    toggleCategoryVisibility,
    deleteCategory,
  } = useAdminCatalog();

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(
    null
  );
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredCategories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return categories;
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        c.slug.toLowerCase().includes(query)
    );
  }, [categories, searchQuery]);

  const handleToggleVisibility = async (category: Category) => {
    setTogglingId(category.publicId);
    try {
      const updated = await toggleCategoryVisibility(category);
      toast.success(
        `"${updated.name}" is now ${updated.isVisible ? "visible" : "hidden"} in the public catalog.`
      );
    } catch (error) {
      toast.error(
        error instanceof ApiClientError
          ? error.message
          : "Failed to update visibility."
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!categoryToDelete) return;
    setIsDeleting(true);
    try {
      await deleteCategory(categoryToDelete.publicId);
      toast.success(`Deleted category "${categoryToDelete.name}".`);
      setCategoryToDelete(null);
    } catch (error) {
      toast.error(
        error instanceof ApiClientError
          ? error.message
          : "Failed to delete category."
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const productsInDeleteTarget = categoryToDelete?.productCount ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Categories</h1>
          <p className="text-sm text-muted-foreground">
            Manage footwear categories and control their public catalog
            visibility.
          </p>
        </div>
        <Link
          href="/admin/categories/new"
          className={buttonVariants({ variant: "default", size: "default" })}
        >
          <Plus className="size-4" />
          New Category
        </Link>
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search categories..."
          className="pl-9"
        />
      </div>

      {isCategoriesLoading ? (
        <div className="space-y-3 rounded-xl border border-border bg-background p-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-12 w-full" />
          ))}
        </div>
      ) : categoriesError ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-center">
          <p className="text-sm font-medium text-foreground">
            {categoriesError}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refreshCategories()}
            className="mt-4"
          >
            Retry
          </Button>
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-background p-12 text-center">
          <p className="text-sm font-medium text-foreground">
            No categories found
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Try clearing your search or create a new category.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-xl border border-border bg-background md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Products</th>
                  <th className="px-4 py-3">Public Visibility</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredCategories.map((category) => {
                  const count = category.productCount ?? 0;
                  const isBusy = togglingId === category.publicId;
                  return (
                    <tr
                      key={category.publicId}
                      className="transition-colors hover:bg-muted/20"
                    >
                      <td className="px-4 py-3.5">
                        <div className="space-y-0.5">
                          <Link
                            href={`/admin/categories/${category.publicId}/edit`}
                            className="font-medium text-foreground hover:underline"
                          >
                            {category.name}
                          </Link>
                          {category.description && (
                            <p className="line-clamp-1 max-w-md text-xs text-muted-foreground">
                              {category.description}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                        /{category.slug}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted-foreground">
                        {count} {count === 1 ? "product" : "products"}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <Switch
                            checked={category.isVisible}
                            disabled={isBusy}
                            onCheckedChange={() =>
                              void handleToggleVisibility(category)
                            }
                            aria-label={`Toggle visibility for ${category.name}`}
                          />
                          <Badge
                            variant={
                              category.isVisible ? "outline" : "secondary"
                            }
                            className={cn(
                              category.isVisible
                                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                : ""
                            )}
                          >
                            {category.isVisible ? "Visible" : "Hidden"}
                          </Badge>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            href={`/admin/categories/${category.publicId}/edit`}
                            className={buttonVariants({
                              variant: "ghost",
                              size: "icon-sm",
                            })}
                            aria-label={`Edit ${category.name}`}
                          >
                            <Edit className="size-4" />
                          </Link>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => setCategoryToDelete(category)}
                            aria-label={`Delete ${category.name}`}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {filteredCategories.map((category) => {
              const count = category.productCount ?? 0;
              const isBusy = togglingId === category.publicId;
              return (
                <div
                  key={category.publicId}
                  className="space-y-3 rounded-xl border border-border bg-background p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="font-medium text-foreground">
                        {category.name}
                      </p>
                      <p className="font-mono text-xs text-muted-foreground">
                        /{category.slug} · {count}{" "}
                        {count === 1 ? "product" : "products"}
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
                  </div>

                  {category.description && (
                    <p className="text-xs text-muted-foreground">
                      {category.description}
                    </p>
                  )}

                  <div className="flex items-center justify-between border-t border-border pt-3">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={category.isVisible}
                        disabled={isBusy}
                        onCheckedChange={() =>
                          void handleToggleVisibility(category)
                        }
                        aria-label={`Toggle visibility for ${category.name}`}
                      />
                      <span className="text-xs text-muted-foreground">
                        Publicly visible
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/admin/categories/${category.publicId}/edit`}
                        className={buttonVariants({
                          variant: "outline",
                          size: "xs",
                        })}
                      >
                        Edit
                      </Link>
                      <Button
                        variant="destructive"
                        size="xs"
                        onClick={() => setCategoryToDelete(category)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <AlertDialog
        open={Boolean(categoryToDelete)}
        onOpenChange={(open) =>
          !open && !isDeleting && setCategoryToDelete(null)
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete category?</AlertDialogTitle>
            <AlertDialogDescription>
              {productsInDeleteTarget > 0
                ? `"${categoryToDelete?.name}" currently contains ${productsInDeleteTarget} product(s) and cannot be deleted until those products are reassigned or deleted.`
                : `Are you sure you want to permanently delete "${categoryToDelete?.name}"?`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            {productsInDeleteTarget === 0 && (
              <AlertDialogAction
                variant="destructive"
                disabled={isDeleting}
                onClick={() => void handleConfirmDelete()}
              >
                {isDeleting ? "Deleting..." : "Delete Category"}
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
