
"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductCard } from "@/features/products/components/product-card";
import { usePublicCatalog } from "@/features/products/components/public-catalog-provider";
import { cn } from "@/lib/utils";

export default function HomePage() {
  const {
    visibleCategories,
    publicProducts,
    isLoading,
    getCategoryByPublicId,
  } = usePublicCatalog();

  const featuredProducts = publicProducts.slice(0, 8);

  return (
    <main className="overflow-hidden bg-[#faf9f6] pb-20 text-[#25231f]">
      {/* Hero */}
      <section className="relative isolate overflow-hidden border-b border-[#e9e5de] bg-[#f0ede6]">
        <div className="pointer-events-none absolute -right-32 -top-32 -z-10 size-[500px] rounded-full border border-[#d9d2c5]/70" />
        <div className="pointer-events-none absolute -right-16 -top-16 -z-10 size-[370px] rounded-full border border-[#d9d2c5]/70" />

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:px-10 lg:py-32">
          <div className="relative z-10 max-w-2xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#d9d2c5] bg-white/60 px-4 py-2">
              <Sparkles className="size-3.5 text-[#9b7952]" />
              <span className="text-[10px] font-semibold tracking-[0.2em] text-[#776b5b] uppercase">
                Ladies&apos; footwear collection
              </span>
            </div>

            <h1 className="font-serif text-5xl leading-[1.08] tracking-[-0.045em] text-[#29251f] sm:text-6xl lg:text-7xl">
              Elegance in
              <br />
              <span className="font-normal italic text-[#9b7952]">
                every step.
              </span>
            </h1>

            <p className="mt-7 max-w-lg text-sm leading-7 text-[#777064] sm:text-base sm:leading-8">
              Discover thoughtfully designed ladies&apos; footwear that brings
              together timeless style, beautiful details, and everyday comfort.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-5">
              <Link
                href="/products"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "h-12 rounded-none bg-[#29251f] px-7 text-xs tracking-[0.12em] text-white uppercase shadow-none hover:bg-[#514638]"
                )}
              >
                Explore collection
                <ArrowRight className="ml-2 size-4" />
              </Link>

              <Link
                href="/products"
                className="group inline-flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-[#5f574c] uppercase"
              >
                Discover more
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[480px]">
            <div className="absolute -inset-4 rotate-3 border border-[#d9d2c5]" />
            <div className="relative flex aspect-[4/5] items-center justify-center overflow-hidden bg-[#e4ded2]">
              <Image
                src="/images/hero-img.jpg"
                alt="A Collection ladies' footwear"
                fill
                preload
                sizes="(max-width: 1024px) 100vw, 480px"
                className="object-cover"
              />

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/45 to-transparent p-7 pt-20">
                <p className="text-[10px] font-medium tracking-[0.25em] text-white/80 uppercase">
                  Curated for you
                </p>
                <p className="mt-2 font-serif text-2xl text-white">
                  A Collection
                </p>
              </div>
            </div>
            <div className="absolute -bottom-8 -left-8 hidden size-28 items-center justify-center rounded-full border border-[#d9d2c5] bg-[#faf9f6] text-center sm:flex">
              <span className="font-serif text-sm leading-5 text-[#84745d] italic">
                Style
                <br />
                meets
                <br />
                comfort
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-24 px-5 pt-20 sm:px-8 lg:px-10 lg:pt-28">
        {/* Categories */}
        <section>
          <div className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[10px] font-semibold tracking-[0.25em] text-[#9b7952] uppercase">
                Find your style
              </p>
              <h2 className="mt-3 font-serif text-3xl tracking-tight sm:text-4xl">
                Explore our collections
              </h2>
            </div>

            <Link
              href="/products"
              className="group inline-flex items-center gap-2 self-start text-xs font-semibold tracking-[0.12em] text-[#716657] uppercase transition-colors hover:text-[#9b7952] sm:self-auto"
            >
              All collections
              <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton
                  key={index}
                  className="h-36 rounded-none bg-[#eeeae3]"
                />
              ))}
            </div>
          ) : visibleCategories.length === 0 ? (
            <div className="border border-dashed border-[#ded8ce] px-6 py-14 text-center text-sm text-[#8b8377]">
              Collections will be available soon.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {visibleCategories.map((category, index) => {
                const count =
                  category.productCount ??
                  publicProducts.filter(
                    (product) =>
                      product.categoryPublicId === category.publicId
                  ).length;

                return (
                  <Link
                    key={category.publicId}
                    href={`/categories/${category.slug}`}
                    className="group relative flex min-h-40 flex-col justify-between overflow-hidden border border-[#e8e3da] bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#c9b99f] hover:shadow-[0_12px_35px_-20px_rgba(65,51,33,0.3)] sm:min-h-48 sm:p-7"
                  >
                    <span className="font-serif text-4xl text-[#e8e1d6] transition-colors group-hover:text-[#c7b69c]">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <div>
                      <div className="flex items-end justify-between gap-2">
                        <h3 className="font-serif text-xl text-[#302b24] sm:text-2xl">
                          {category.name}
                        </h3>
                        <ArrowRight className="mb-1 size-4 shrink-0 text-[#9b7952] transition-transform group-hover:translate-x-1" />
                      </div>
                      <p className="mt-2 text-[10px] tracking-[0.15em] text-[#968c7e] uppercase">
                        {count} {count === 1 ? "design" : "designs"}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Featured Products */}
        <section>
          <div className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[10px] font-semibold tracking-[0.25em] text-[#9b7952] uppercase">
                The edit
              </p>
              <h2 className="mt-3 font-serif text-3xl tracking-tight sm:text-4xl">
                Featured designs
              </h2>
              <p className="mt-2 text-sm text-[#8b8377]">
                A closer look at our selected styles.
              </p>
            </div>

            <Link
              href="/products"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-11 rounded-none border-[#d9d2c5] bg-transparent px-5 text-xs tracking-[0.1em] text-[#514638] uppercase hover:bg-[#eeeae3]"
              )}
            >
              View full collection
              <ArrowRight className="ml-2 size-3.5" />
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="space-y-3">
                  <Skeleton className="aspect-[4/5] rounded-none bg-[#eeeae3]" />
                  <Skeleton className="h-3 w-20 bg-[#eeeae3]" />
                  <Skeleton className="h-5 w-36 bg-[#eeeae3]" />
                </div>
              ))}
            </div>
          ) : featuredProducts.length === 0 ? (
            <div className="border border-dashed border-[#ded8ce] px-6 py-16 text-center">
              <p className="font-serif text-2xl text-[#514638]">
                Something beautiful is coming.
              </p>
              <p className="mt-2 text-sm text-[#8b8377]">
                New designs will be added to the collection soon.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-4">
              {featuredProducts.map((product) => (
                <ProductCard
                  key={product.publicId}
                  product={product}
                  category={getCategoryByPublicId(product.categoryPublicId)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Closing banner */}
        <section className="relative overflow-hidden bg-[#eae5dc] px-6 py-14 text-center sm:px-12 sm:py-20">
          <div className="pointer-events-none absolute -right-20 -top-28 size-64 rounded-full border border-[#d3c8b7]" />
          <div className="pointer-events-none absolute -bottom-36 -left-20 size-72 rounded-full border border-[#d3c8b7]" />

          <p className="relative text-[10px] font-semibold tracking-[0.25em] text-[#9b7952] uppercase">
            Your next favourite pair
          </p>
          <h2 className="relative mx-auto mt-4 max-w-xl font-serif text-3xl leading-tight tracking-tight text-[#302b24] sm:text-5xl">
            Find the style that feels like you.
          </h2>
          <Link
            href="/products"
            className={cn(
              buttonVariants({ size: "lg" }),
              "relative mt-8 h-12 rounded-none bg-[#29251f] px-7 text-xs tracking-[0.12em] text-white uppercase hover:bg-[#514638]"
            )}
          >
            Explore all designs
            <ArrowRight className="ml-2 size-4" />
          </Link>
        </section>
      </div>
    </main>
  );
}
