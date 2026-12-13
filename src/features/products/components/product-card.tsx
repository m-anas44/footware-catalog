"use client";

import Image from "next/image";
import Link from "next/link";
import { formatCurrency, resolveColorHex } from "@/lib/colors";
import type { Category, Product } from "@/types";

interface ProductCardProps {
  product: Product;
  category?: Category;
}

export function ProductCard({ product, category }: ProductCardProps) {
  const primaryImage =
    product.images.find((img) => img.isPrimary) ?? product.images[0];
  const categoryName = category?.name ?? product.category?.name ?? "Footwear";

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group block focus-visible:outline-none"
    >
      <article className="space-y-3">
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-border/60 bg-[#F5F4F1]">
          {primaryImage ? (
            <Image
              src={primaryImage.secureUrl}
              alt={primaryImage.alt || product.name}
              fill
              unoptimized
              className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
              No image
            </div>
          )}
          {product.images.length > 1 && (
            <span className="absolute right-2.5 bottom-2.5 rounded-full bg-background/85 px-2 py-0.5 text-[11px] font-medium text-foreground backdrop-blur-xs">
              {product.images.length} views
            </span>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              {categoryName}
            </span>
            <span className="text-xs text-muted-foreground">
              {product.sizes.length}{" "}
              {product.sizes.length === 1 ? "size" : "sizes"}
            </span>
          </div>

          <h3 className="line-clamp-1 text-base font-medium tracking-tight text-foreground transition-colors group-hover:text-foreground/75">
            {product.name}
          </h3>

          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-semibold text-foreground">
              {formatCurrency(product.pairPrice)}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                / pair
              </span>
            </p>
            {product.dozenDealEnabled && product.dozenDealPrice !== undefined && (
              <span className="text-[11px] font-medium text-muted-foreground">
                12 pairs: {formatCurrency(product.dozenDealPrice)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 pt-0.5">
            {product.colors.slice(0, 5).map((color) => (
              <span
                key={color.name}
                title={color.name}
                className="size-3.5 rounded-full border border-border/80"
                style={{
                  backgroundColor: resolveColorHex(color.name, color.hex),
                }}
              />
            ))}
            {product.colors.length > 5 && (
              <span className="text-[11px] text-muted-foreground">
                +{product.colors.length - 5}
              </span>
            )}
          </div>
        </div>
      </article>
    </Link>
  );
}
