"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { productApi } from "@/features/products/api/product-api";
import { ProductForm } from "@/features/products/components/product-form";
import type { Product } from "@/types";
import { cn } from "@/lib/utils";

interface LoadState {
  loadedId: string | null;
  product: Product | null;
  notFound: boolean;
}

export function EditProductView({ id }: { id: string }) {
  const [state, setState] = useState<LoadState>({
    loadedId: null,
    product: null,
    notFound: false,
  });

  useEffect(() => {
    let active = true;

    productApi
      .getAdminProduct(id)
      .then((fetched) => {
        if (!active) return;
        setState({ loadedId: id, product: fetched, notFound: false });
      })
      .catch(() => {
        if (!active) return;
        setState({ loadedId: id, product: null, notFound: true });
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
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-8 w-56" />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Skeleton className="h-96 rounded-xl lg:col-span-8" />
          <Skeleton className="h-64 rounded-xl lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (state.notFound || !state.product) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-xl font-semibold">Product not found</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          The requested product does not exist or has been deleted.
        </p>
        <Link
          href="/admin/products"
          className={cn(buttonVariants({ variant: "default" }), "mt-5")}
        >
          <ArrowLeft className="size-4" />
          Back to Products
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to Products
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">
          Edit {state.product.name}
        </h1>
        <p className="text-sm text-muted-foreground">
          Update product details, imagery, status, colors, and sizes.
        </p>
      </div>

      <ProductForm initialProduct={state.product} />
    </div>
  );
}
