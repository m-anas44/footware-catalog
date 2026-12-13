
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

import { PublicCatalogBrowser } from "@/features/products/components/public-catalog-browser";

export const metadata: Metadata = {
  title: "Our Collection | Footwear",
  description:
    "Explore our collection of ladies' footwear and discover your next favourite style.",
};

export default function ProductsPage() {
  return (
    <main className="min-h-screen bg-[#faf9f6] text-[#25231f]">
      {/* Collection Hero */}
      <section className="relative overflow-hidden border-b border-[#e9e5de] bg-[#f0ede6]">
        <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-10 sm:py-20 lg:px-16 lg:py-24">
          <div className="max-w-3xl">
            <div className="mb-6 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9b7952]">
              <Sparkles className="size-3.5" strokeWidth={1.5} />
              Discover your style
            </div>

            <h1 className="font-serif text-5xl leading-[1.08] tracking-tight text-[#302d27] sm:text-6xl lg:text-7xl">
              The collection
            </h1>

            <div className="mt-7 flex flex-col justify-between gap-7 sm:flex-row sm:items-end">
              <p className="max-w-xl text-sm leading-7 text-[#777064] sm:text-base sm:leading-8">
                Explore our complete selection of ladies' footwear. From
                everyday essentials to statement styles, discover designs
                that complement every occasion.
              </p>

              <Link
                href="/"
                className="group inline-flex w-fit shrink-0 items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#716657] transition-colors hover:text-[#9b7952]"
              >
                Back to home
                <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>

          {/* Decorative accent */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-24 hidden size-80 rounded-full border border-[#d8cfc0]/50 lg:block"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -top-16 hidden size-64 rounded-full border border-[#d8cfc0]/50 lg:block"
          />
        </div>
      </section>

      {/* Collection Browser */}
      <section className="mx-auto max-w-[1440px] px-5 py-12 sm:px-10 sm:py-16 lg:px-16 lg:py-20">
        <PublicCatalogBrowser />
      </section>
    </main>
  );
}
