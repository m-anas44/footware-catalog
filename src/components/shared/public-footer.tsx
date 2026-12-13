
"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { usePublicCatalog } from "@/features/products/components/public-catalog-provider";

export function PublicFooter() {
  const { visibleCategories } = usePublicCatalog();

  return (
    <footer className="border-t border-[#e5e0d7] bg-[#f0ede6] text-[#302d27]">
      <div className="mx-auto max-w-[1440px] px-5 py-12 sm:px-10 sm:py-16 lg:px-16">

        {/* Main Footer Content */}
        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-16">

          {/* Brand */}
          <div className="space-y-5 lg:col-span-6">
            <Link href="/" className="inline-flex items-center gap-3">
              <Image
                src="/logo.png"
                alt="A Collection"
                width={40}
                height={40}
                className="size-10 object-contain"
              />

              <span className="font-serif text-2xl tracking-tight text-[#302d27]">
                A Collection
              </span>
            </Link>

            <p className="max-w-sm text-sm leading-7 text-[#777064]">
              Discover thoughtfully curated ladies&apos; footwear, with
              distinctive designs, versatile colours, and styles for
              every occasion.
            </p>

            <Link
              href="/products"
              className="group inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#8c7658] transition-colors hover:text-[#29271f]"
            >
              Explore the collection
              <ArrowUpRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>

          {/* Categories */}
          <div className="space-y-5 lg:col-span-3">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9b7952]">
              Categories
            </h2>

            <ul className="space-y-3">
              {visibleCategories.map((category) => (
                <li key={category.publicId}>
                  <Link
                    href={`/categories/${category.slug}`}
                    className="text-sm text-[#777064] transition-colors hover:text-[#29271f]"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}

              {visibleCategories.length === 0 && (
                <li className="text-sm text-[#938a7d]">
                  No categories available.
                </li>
              )}
            </ul>
          </div>

          {/* Navigation */}
          <div className="space-y-5 lg:col-span-3">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9b7952]">
              Explore
            </h2>

            <ul className="space-y-3">
              <li>
                <Link
                  href="/"
                  className="text-sm text-[#777064] transition-colors hover:text-[#29271f]"
                >
                  Home
                </Link>
              </li>

              <li>
                <Link
                  href="/products"
                  className="text-sm text-[#777064] transition-colors hover:text-[#29271f]"
                >
                  All Footwear
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Footer Bottom */}
        <div className="mt-14 flex flex-col gap-3 border-t border-[#ded8ce] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[10px] tracking-wide text-[#938a7d]">
            © {new Date().getFullYear()} A Collection. All rights reserved.
          </p>

          <p className="text-[10px] uppercase tracking-[0.15em] text-[#938a7d]">
            Designed for every occasion
          </p>
        </div>
      </div>
    </footer>
  );
}
