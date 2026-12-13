"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { productApi } from "@/features/products/api/product-api";
import { ProductCard } from "@/features/products/components/product-card";
import { usePublicCatalog } from "@/features/products/components/public-catalog-provider";
import { formatCurrency, resolveColorHex } from "@/lib/colors";
import type { Product } from "@/types";
import { cn } from "@/lib/utils";

interface ProductDetailViewProps {
  slug: string;
}

interface ProductLoadState {
  loadedSlug: string | null;
  product: Product | null;
  notFound: boolean;
}

export function ProductDetailView({ slug }: ProductDetailViewProps) {
  const { publicProducts, getCategoryByPublicId } = usePublicCatalog();

  const [loadState, setLoadState] = useState<ProductLoadState>({
    loadedSlug: null,
    product: null,
    notFound: false,
  });

  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    productApi
      .getPublicProductBySlug(slug)
      .then((fetched) => {
        if (!active) return;
        setLoadState({ loadedSlug: slug, product: fetched, notFound: false });
        setSelectedImageId(null);
        setSelectedColor(null);
        setSelectedSize(null);
      })
      .catch(() => {
        if (!active) return;
        setLoadState({ loadedSlug: slug, product: null, notFound: true });
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const isLoading = loadState.loadedSlug !== slug;
  const product = loadState.product;

  const orderedImages = useMemo(() => {
    if (!product) return [];
    const primary = product.images.find((img) => img.isPrimary);
    const rest = product.images.filter((img) => !img.isPrimary);
    return primary ? [primary, ...rest] : product.images;
  }, [product]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <Skeleton className="mb-6 h-4 w-48" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-3 lg:col-span-7">
            <Skeleton className="aspect-[4/3] w-full rounded-xl" />
            <div className="grid grid-cols-4 gap-3">
              <Skeleton className="aspect-[4/3] rounded-lg" />
              <Skeleton className="aspect-[4/3] rounded-lg" />
            </div>
          </div>
          <div className="space-y-6 lg:col-span-5">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-9 w-64" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        </div>
      </div>
    );
  }

  const category = product
    ? getCategoryByPublicId(product.categoryPublicId) ?? product.category
    : undefined;

  if (loadState.notFound || !product || !category) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <p className="text-sm font-medium text-muted-foreground">
          Product Unavailable
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          This product is not currently available.
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          It may be saved as a draft or belong to a hidden category.
        </p>
        <Link
          href="/products"
          className={cn(buttonVariants({ variant: "default" }), "mt-6")}
        >
          <ArrowLeft className="size-4" />
          Back to Catalog
        </Link>
      </div>
    );
  }

  const activeImage =
    orderedImages.find((img) => img.publicId === selectedImageId) ??
    orderedImages[0];

  const activeColorName = selectedColor ?? product.colors[0]?.name ?? "";
  const activeSize = selectedSize ?? product.sizes[0] ?? "";

  const relatedProducts = publicProducts
    .filter(
      (p) =>
        p.categoryPublicId === product.categoryPublicId &&
        p.publicId !== product.publicId
    )
    .slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"
      >
        <Link href="/" className="hover:text-foreground">
          Catalog
        </Link>
        <span>/</span>
        <Link
          href={`/categories/${category.slug}`}
          className="hover:text-foreground"
        >
          {category.name}
        </Link>
        <span>/</span>
        <span className="font-medium text-foreground">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Image Gallery */}
        <div className="space-y-3 lg:col-span-7">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-border/70 bg-[#F5F4F1]">
            {activeImage ? (
              <Image
                src={activeImage.secureUrl}
                alt={activeImage.alt || product.name}
                fill
                unoptimized
                priority
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No image available
              </div>
            )}
          </div>

          {orderedImages.length > 1 && (
            <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
              {orderedImages.map((img) => {
                const isSelected = activeImage?.publicId === img.publicId;
                return (
                  <button
                    key={img.publicId}
                    type="button"
                    onClick={() => setSelectedImageId(img.publicId)}
                    aria-label={`View ${img.alt || product.name}`}
                    className={cn(
                      "relative aspect-[4/3] overflow-hidden rounded-lg border bg-[#F5F4F1] transition-all",
                      isSelected
                        ? "border-primary ring-2 ring-primary/20"
                        : "border-border/70 opacity-75 hover:opacity-100"
                    )}
                  >
                    <Image
                      src={img.secureUrl}
                      alt={img.alt || product.name}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Product Specifications */}
        <div className="flex flex-col space-y-6 lg:col-span-5">
          <div className="space-y-2.5">
            <Link href={`/categories/${category.slug}`}>
              <Badge variant="secondary" className="font-normal">
                {category.name}
              </Badge>
            </Link>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {product.name}
            </h1>

            <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-muted/20 px-4 py-3">
                <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  Price per Pair
                </p>
                <p className="mt-0.5 text-xl font-semibold tracking-tight text-foreground">
                  {formatCurrency(product.pairPrice)}
                </p>
              </div>
              {product.dozenDealEnabled &&
                product.dozenDealPrice !== undefined && (
                  <div className="rounded-lg border border-primary/25 bg-primary/5 px-4 py-3">
                    <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                      12 Pairs Deal
                    </p>
                    <p className="mt-0.5 text-xl font-semibold tracking-tight text-foreground">
                      {formatCurrency(product.dozenDealPrice)}
                    </p>
                  </div>
                )}
            </div>

            {product.description ? (
              <p className="pt-1 text-sm leading-relaxed text-muted-foreground">
                {product.description}
              </p>
            ) : (
              <p className="pt-1 text-sm text-muted-foreground italic">
                More details available on request.
              </p>
            )}
          </div>

          <Separator />

          {/* Colors */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-foreground">Color</span>
              <span className="text-muted-foreground">{activeColorName}</span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {product.colors.map((color) => {
                const isSelected = activeColorName === color.name;
                return (
                  <button
                    key={color.name}
                    type="button"
                    onClick={() => setSelectedColor(color.name)}
                    className={cn(
                      "flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                      isSelected
                        ? "border-primary bg-muted text-foreground"
                        : "border-border bg-background text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                    )}
                  >
                    <span
                      className="flex size-3.5 items-center justify-center rounded-full border border-border/80"
                      style={{
                        backgroundColor: resolveColorHex(color.name, color.hex),
                      }}
                    >
                      {isSelected && (
                        <Check className="size-2.5 text-white mix-blend-difference" />
                      )}
                    </span>
                    {color.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sizes */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-foreground">
                Available Sizes (EU)
              </span>
              <span className="text-muted-foreground">
                {product.sizes.length}{" "}
                {product.sizes.length === 1 ? "size" : "sizes"}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-4">
              {product.sizes.map((size) => {
                const isSelected = activeSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={cn(
                      "flex h-10 items-center justify-center rounded-lg border text-sm font-medium transition-colors",
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-foreground hover:border-foreground/40"
                    )}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          <Separator />

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/products"
              className={buttonVariants({ variant: "outline", size: "default" })}
            >
              <ArrowLeft className="size-4" />
              All Footwear
            </Link>
            <Link
              href={`/categories/${category.slug}`}
              className={buttonVariants({ variant: "ghost", size: "default" })}
            >
              More in {category.name}
            </Link>
          </div>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="mt-16 border-t border-border pt-12">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-lg font-semibold tracking-tight">
              More in {category.name}
            </h2>
            <Link
              href={`/categories/${category.slug}`}
              className="text-sm font-medium text-muted-foreground hover:text-foreground"
            >
              View all
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((item) => (
              <ProductCard
                key={item.publicId}
                product={item}
                category={getCategoryByPublicId(item.categoryPublicId)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
