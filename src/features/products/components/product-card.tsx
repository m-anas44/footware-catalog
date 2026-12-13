"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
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
      className="group block min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9a8060] focus-visible:ring-offset-4"
    >
      <article>
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#eeeae2]">
          {primaryImage ? (
            <Image
              src={primaryImage.secureUrl}
              alt={primaryImage.alt || product.name}
              fill
              unoptimized
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.045]"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-[#827b6f]">
              Image coming soon
            </div>
          )}

          <span className="absolute left-3 top-3 bg-[#faf9f6]/90 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.15em] text-[#625a4d] backdrop-blur-sm">
            {categoryName}
          </span>

          {product.images.length > 1 && (
            <span className="absolute bottom-3 right-3 bg-[#faf9f6]/90 px-2.5 py-1.5 text-[9px] uppercase tracking-[0.12em] text-[#625a4d] backdrop-blur-sm">
              {product.images.length} views
            </span>
          )}

          <span className="absolute bottom-3 left-3 flex size-9 translate-y-2 items-center justify-center bg-[#faf9f6] text-[#29271f] opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <ArrowUpRight className="size-4" />
          </span>
        </div>

        <div className="pt-4">
          <div className="flex items-start justify-between gap-3">
            <h3 className="line-clamp-1 font-serif text-lg leading-tight text-[#302d27] transition-colors group-hover:text-[#9a8060] sm:text-xl">
              {product.name}
            </h3>
            <span className="shrink-0 pt-1 text-[10px] text-[#8a8378]">
              {product.sizes.length} sizes
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-[#39362f]">
              {formatCurrency(product.pairPrice)}
              <span className="ml-1 text-[10px] font-normal text-[#8a8378]">
                / pair
              </span>
            </p>

            {product.dozenDealEnabled &&
              product.dozenDealPrice !== undefined && (
                <span className="text-[10px] text-[#8a8378]">
                  12 pairs: {formatCurrency(product.dozenDealPrice)}
                </span>
              )}
          </div>

          {product.colors.length > 0 && (
            <div className="mt-3 flex items-center gap-1.5">
              {product.colors.slice(0, 6).map((color) => (
                <span
                  key={color.name}
                  title={color.name}
                  className="size-3 rounded-full border border-black/10"
                  style={{
                    backgroundColor: resolveColorHex(color.name, color.hex),
                  }}
                />
              ))}
              {product.colors.length > 6 && (
                <span className="ml-1 text-[10px] text-[#8a8378]">
                  +{product.colors.length - 6}
                </span>
              )}
            </div>
          )}
        </div>
      </article>
    </Link>
  );
}