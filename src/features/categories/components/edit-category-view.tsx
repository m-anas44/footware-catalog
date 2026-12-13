"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { categoryApi } from "@/features/categories/api/category-api";
import { CategoryForm } from "@/features/categories/components/category-form";
import type { Category } from "@/types";
import { cn } from "@/lib/utils";

interface LoadState {
  loadedId: string | null;
  category: Category | null;
  notFound: boolean;
}

export function EditCategoryView({ id }: { id: string }) {
  const [state, setState] = useState<LoadState>({
    loadedId: null,
    category: null,
    notFound: false,
  });

  useEffect(() => {
    let active = true;

    categoryApi
      .getAdminCategory(id)
      .then((fetched) => {
        if (!active) return;
        setState({ loadedId: id, category: fetched, notFound: false });
      })
      .catch(() => {
        if (!active) return;
        setState({ loadedId: id, category: null, notFound: true });
      });

    return () => {
      active = false;
    };
  }, [id]);

  const isLoading = state.loadedId !== id;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-8 w-56" />
        </div>
        <Skeleton className="h-80 max-w-2xl rounded-xl" />
      </div>
    );
  }

  if (state.notFound || !state.category) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-xl font-semibold">Category not found</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          The requested category does not exist or has been deleted.
        </p>
        <Link
          href="/admin/categories"
          className={cn(buttonVariants({ variant: "default" }), "mt-5")}
        >
          <ArrowLeft className="size-4" />
          Back to Categories
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link
          href="/admin/categories"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to Categories
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">
          Edit {state.category.name}
        </h1>
        <p className="text-sm text-muted-foreground">
          Update category metadata and public catalog visibility.
        </p>
      </div>

      <CategoryForm initialCategory={state.category} />
    </div>
  );
}
