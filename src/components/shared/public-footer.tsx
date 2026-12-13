"use client";

import Link from "next/link";
import { usePublicCatalog } from "@/features/products/components/public-catalog-provider";

export function PublicFooter() {
  const { visibleCategories } = usePublicCatalog();

  return (
    <footer className="border-t border-border bg-muted/30">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between lg:px-8">
        <div className="max-w-xs space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold tracking-tight">
            <span className="flex size-6 items-center justify-center rounded bg-primary text-[10px] font-bold tracking-wider text-primary-foreground">
              AC
            </span>
            <span>A Collection</span>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Footwear catalog featuring everyday shoes, available colors, sizes,
            and pair pricing.
          </p>
        </div>

        <div className="flex flex-wrap gap-10 text-sm">
          <div className="space-y-2.5">
            <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Categories
            </p>
            <ul className="space-y-1.5">
              {visibleCategories.map((cat) => (
                <li key={cat.publicId}>
                  <Link
                    href={`/categories/${cat.slug}`}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Directory
            </p>
            <ul className="space-y-1.5">
              <li>
                <Link
                  href="/products"
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  All Footwear
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
