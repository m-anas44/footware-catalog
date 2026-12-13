
"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { productApi } from "@/features/products/api/product-api";
import { ProductCard } from "@/features/products/components/product-card";
import { usePublicCatalog } from "@/features/products/components/public-catalog-provider";

import { formatCurrency, resolveColorHex } from "@/lib/colors";
import { cn } from "@/lib/utils";

import type { Product } from "@/types";

interface ProductDetailViewProps {
  slug: string;
}

interface ProductLoadState {
  loadedSlug: string | null;
  product: Product | null;
  notFound: boolean;
}

const INITIAL_LOAD_STATE: ProductLoadState = {
  loadedSlug: null,
  product: null,
  notFound: false,
};

export function ProductDetailView({ slug }: ProductDetailViewProps) {
  const { publicProducts, getCategoryByPublicId } = usePublicCatalog();

  const [loadState, setLoadState] =
    useState<ProductLoadState>(INITIAL_LOAD_STATE);

  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);

  // Fetch product details
  useEffect(() => {
    let active = true;

    productApi
      .getPublicProductBySlug(slug)
      .then((fetched) => {
        if (!active) return;

        setLoadState({
          loadedSlug: slug,
          product: fetched,
          notFound: false,
        });

        setSelectedImageId(null);
        setSelectedColor(null);
        setSelectedSize(null);
      })
      .catch(() => {
        if (!active) return;

        setLoadState({
          loadedSlug: slug,
          product: null,
          notFound: true,
        });

        setSelectedImageId(null);
        setSelectedColor(null);
        setSelectedSize(null);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const isLoading = loadState.loadedSlug !== slug;
  const product = isLoading ? null : loadState.product;

  // Resolve category
  const category = product
    ? getCategoryByPublicId(product.categoryPublicId) ?? product.category
    : undefined;

  // Keep primary image first
  const orderedImages = useMemo(() => {
    if (!product) return [];

    const primary = product.images.find((image) => image.isPrimary);
    const remaining = product.images.filter((image) => !image.isPrimary);

    return primary ? [primary, ...remaining] : product.images;
  }, [product]);

  // Selected image
  const activeImage =
    orderedImages.find((image) => image.publicId === selectedImageId) ??
    orderedImages[0];

  // Selected specifications
  const activeColorName =
    selectedColor ?? product?.colors[0]?.name ?? "";

  const activeSize = selectedSize ?? product?.sizes[0] ?? "";

  // Related products
  const relatedProducts = product
    ? publicProducts
        .filter(
          (item) =>
            item.categoryPublicId === product.categoryPublicId &&
            item.publicId !== product.publicId
        )
        .slice(0, 4)
    : [];

  // Loading state
  if (isLoading) {
    return (
      <main className="min-h-screen bg-[#faf9f6] text-[#25231f]">
        <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-10 lg:px-16 lg:py-12">
          <Skeleton className="mb-8 h-3 w-64 bg-[#eeeae2]" />

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-16">
            <div className="space-y-4 lg:col-span-7">
              <Skeleton className="aspect-[4/5] w-full bg-[#eeeae2]" />

              <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Skeleton
                    key={index}
                    className="aspect-[4/5] bg-[#eeeae2]"
                  />
                ))}
              </div>
            </div>

            <div className="space-y-7 lg:col-span-5 lg:pt-8">
              <Skeleton className="h-3 w-24 bg-[#eeeae2]" />
              <Skeleton className="h-12 w-3/4 bg-[#eeeae2]" />
              <Skeleton className="h-20 w-full bg-[#eeeae2]" />
              <Skeleton className="h-24 w-full bg-[#eeeae2]" />
              <Skeleton className="h-px w-full bg-[#eeeae2]" />
              <Skeleton className="h-8 w-40 bg-[#eeeae2]" />
              <Skeleton className="h-14 w-full bg-[#eeeae2]" />
            </div>
          </div>
        </div>
      </main>
    );
  }

  // Product unavailable
  if (loadState.notFound || !product || !category) {
    return (
      <main className="flex min-h-[75vh] items-center justify-center bg-[#faf9f6] px-5 text-[#25231f]">
        <div className="max-w-md text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#9b7952]">
            Product unavailable
          </p>

          <h1 className="mt-5 font-serif text-3xl leading-tight sm:text-4xl">
            This design is no longer available.
          </h1>

          <p className="mt-4 text-sm leading-7 text-[#827b6f]">
            The product may have been removed, saved as a draft, or belong to
            a category that is currently unavailable.
          </p>

          <Link
            href="/products"
            className={cn(
              buttonVariants({ size: "lg" }),
              "mt-8 h-12 rounded-none bg-[#29271f] px-7 text-xs uppercase tracking-[0.12em] text-white hover:bg-[#494337]"
            )}
          >
            <ArrowLeft className="mr-2 size-4" />
            Back to collection
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#faf9f6] text-[#25231f]">
      <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-10 lg:px-16 lg:py-12">

        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-8 flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-[#938a7d]"
        >
          <Link href="/" className="transition-colors hover:text-[#29271f]">
            Home
          </Link>

          <span>/</span>

          <Link
            href={`/categories/${category.slug}`}
            className="transition-colors hover:text-[#29271f]"
          >
            {category.name}
          </Link>

          <span>/</span>

          <span className="font-semibold text-[#39362f]">
            {product.name}
          </span>
        </nav>

        {/* Main Product Section */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-16">

          {/* Product Gallery */}
          <section className="space-y-4 lg:col-span-7">
            <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#eeeae2]">

              {activeImage ? (
                <Image
                  src={activeImage.secureUrl}
                  alt={activeImage.alt || product.name}
                  fill
                  unoptimized
                  priority
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover transition-transform duration-700"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-[#827b6f]">
                  Image coming soon
                </div>
              )}

              <span className="absolute bottom-4 left-4 bg-[#faf9f6]/90 px-4 py-2 text-[9px] uppercase tracking-[0.16em] text-[#625a4d] backdrop-blur-sm">
                {category.name}
              </span>
            </div>

            {/* Thumbnail Gallery */}
            {orderedImages.length > 1 && (
              <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
                {orderedImages.map((image) => {
                  const isSelected =
                    activeImage?.publicId === image.publicId;

                  return (
                    <button
                      key={image.publicId}
                      type="button"
                      onClick={() => setSelectedImageId(image.publicId)}
                      aria-label={`View ${image.alt || product.name}`}
                      aria-pressed={isSelected}
                      className={cn(
                        "relative aspect-[4/5] overflow-hidden bg-[#eeeae2] transition-all duration-300",
                        isSelected
                          ? "outline-2 outline-offset-2 outline-[#9b7952]"
                          : "opacity-65 hover:opacity-100"
                      )}
                    >
                      <Image
                        src={image.secureUrl}
                        alt={image.alt || product.name}
                        fill
                        unoptimized
                        sizes="(max-width: 640px) 22vw, 120px"
                        className="object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Product Information */}
          <section className="flex flex-col lg:col-span-5 lg:pt-8">

            {/* Heading */}
            <div>
              <Link
                href={`/categories/${category.slug}`}
                className="inline-block text-[10px] font-semibold uppercase tracking-[0.25em] text-[#9b7952] transition-colors hover:text-[#29271f]"
              >
                {category.name}
              </Link>

              <h1 className="mt-4 font-serif text-4xl leading-tight tracking-tight text-[#302d27] sm:text-5xl">
                {product.name}
              </h1>

              {product.description ? (
                <p className="mt-5 max-w-lg text-sm leading-7 text-[#777166]">
                  {product.description}
                </p>
              ) : (
                <p className="mt-5 text-sm leading-7 text-[#938a7d]">
                  A closer look at this design from our collection.
                </p>
              )}
            </div>

            {/* Pricing */}
            <div
              className={cn(
                "mt-9 grid grid-cols-1 gap-px bg-[#ded8ce]",
                product.dozenDealEnabled &&
                  product.dozenDealPrice !== undefined &&
                  "sm:grid-cols-2"
              )}
            >
              <div className="bg-[#f1eee8] px-5 py-5">
                <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#827b6f]">
                  Price per pair
                </p>

                <p className="mt-2 font-serif text-3xl text-[#302d27]">
                  {formatCurrency(product.pairPrice)}
                </p>
              </div>

              {product.dozenDealEnabled &&
                product.dozenDealPrice !== undefined && (
                  <div className="bg-[#eae5dc] px-5 py-5">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#827b6f]">
                      12 pairs collection deal
                    </p>

                    <p className="mt-2 font-serif text-3xl text-[#302d27]">
                      {formatCurrency(product.dozenDealPrice)}
                    </p>
                  </div>
                )}
            </div>

            <div className="my-9 h-px bg-[#e5e0d7]" />

            {/* Available Colours */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#39362f]">
                  Available colours
                </h2>

                {activeColorName && (
                  <span className="text-xs text-[#827b6f]">
                    {activeColorName}
                  </span>
                )}
              </div>

              {product.colors.length > 0 ? (
                <div className="flex flex-wrap gap-4">
                  {product.colors.map((color) => {
                    const isSelected = activeColorName === color.name;

                    return (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() => setSelectedColor(color.name)}
                        aria-label={`Select ${color.name}`}
                        aria-pressed={isSelected}
                        title={color.name}
                        className={cn(
                          "flex size-10 items-center justify-center rounded-full border transition-all duration-200",
                          isSelected
                            ? "border-[#8c7658] ring-2 ring-[#8c7658]/20 ring-offset-2 ring-offset-[#faf9f6]"
                            : "border-black/10 hover:scale-105"
                        )}
                        style={{
                          backgroundColor: resolveColorHex(
                            color.name,
                            color.hex
                          ),
                        }}
                      >
                        {isSelected && (
                          <Check className="size-4 text-white drop-shadow-md" />
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-[#938a7d]">
                  Contact us for available colour options.
                </p>
              )}
            </section>

            <div className="my-9 h-px bg-[#e5e0d7]" />

            {/* Available Sizes */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#39362f]">
                  Available sizes (EU)
                </h2>

                <span className="text-xs text-[#827b6f]">
                  {product.sizes.length}{" "}
                  {product.sizes.length === 1 ? "option" : "options"}
                </span>
              </div>

              {product.sizes.length > 0 ? (
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                  {product.sizes.map((size) => {
                    const isSelected = activeSize === size;

                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        aria-pressed={isSelected}
                        className={cn(
                          "flex h-12 items-center justify-center border text-sm transition-colors duration-200",
                          isSelected
                            ? "border-[#29271f] bg-[#29271f] text-white"
                            : "border-[#ded8ce] bg-transparent text-[#39362f] hover:border-[#9b7952]"
                        )}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-[#938a7d]">
                  Contact us for available sizes.
                </p>
              )}
            </section>

            {/* Bottom Actions */}
            <div className="mt-10 border-t border-[#e5e0d7] pt-7">
              <p className="text-xs leading-6 text-[#827b6f]">
                Interested in this design? Explore more styles from our
                collection or contact us to discuss availability and
                ordering details.
              </p>

              <Link
                href="/products"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "mt-5 h-12 w-full rounded-none bg-[#29271f] text-xs uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#494337]"
                )}
              >
                <ArrowLeft className="mr-2 size-4" />
                Continue exploring
              </Link>

              <Link
                href={`/categories/${category.slug}`}
                className="mt-4 block text-center text-[10px] font-medium uppercase tracking-[0.14em] text-[#827b6f] transition-colors hover:text-[#29271f]"
              >
                More from {category.name}
              </Link>
            </div>
          </section>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-24 border-t border-[#e5e0d7] pt-12">

            <div className="mb-9 flex items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9b7952]">
                  Keep exploring
                </p>

                <h2 className="mt-3 font-serif text-3xl text-[#302d27] sm:text-4xl">
                  More from {category.name}
                </h2>
              </div>

              <Link
                href={`/categories/${category.slug}`}
                className="shrink-0 text-xs font-medium text-[#746b5d] transition-colors hover:text-[#29271f]"
              >
                View all
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-7">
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
    </main>
  );
}
