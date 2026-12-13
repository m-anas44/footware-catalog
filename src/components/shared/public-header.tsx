"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { usePublicCatalog } from "@/features/products/components/public-catalog-provider";
import { cn } from "@/lib/utils";

export function PublicHeader() {
  const pathname = usePathname();
  const { visibleCategories } = usePublicCatalog();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <div className="bg-[#29271f] px-4 py-2 text-center text-[9px] font-medium uppercase tracking-[0.2em] text-[#e8dfd1]">
        Discover the collection · Explore timeless styles
      </div>

      <header className="sticky top-0 z-40 border-b border-[#e9e5dd] bg-[#faf9f6]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between gap-5 px-5 sm:px-10 lg:px-16">
          <Link
            href="/"
            className="group flex items-center gap-3"
          >
            <Image
              src="/logo.png"
              alt="A Collection"
              width={40}
              height={40}
              preload
              className="size-10 object-contain"
            />
            <span>
              <span className="block font-serif text-xl leading-none tracking-wide text-[#302d27]">
                A Collection
              </span>
              <span className="mt-1 block text-[8px] uppercase tracking-[0.24em] text-[#938a7d]">
                Footwear
              </span>
            </span>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-7 lg:flex"
          >
            <Link
              href="/"
              className={cn(
                "text-[10px] font-semibold uppercase tracking-[0.13em] transition-colors",
                pathname === "/"
                  ? "text-[#9a8060]"
                  : "text-[#777166] hover:text-[#29271f]"
              )}
            >
              Home
            </Link>

            <Link
              href="/products"
              className={cn(
                "text-[10px] font-semibold uppercase tracking-[0.13em] transition-colors",
                pathname === "/products"
                  ? "text-[#9a8060]"
                  : "text-[#777166] hover:text-[#29271f]"
              )}
            >
              All footwear
            </Link>

            {visibleCategories.slice(0, 4).map((category) => {
              const href = `/categories/${category.slug}`;
              const isActive = pathname === href;

              return (
                <Link
                  key={category.publicId}
                  href={href}
                  className={cn(
                    "text-[10px] font-semibold uppercase tracking-[0.13em] transition-colors",
                    isActive
                      ? "text-[#9a8060]"
                      : "text-[#777166] hover:text-[#29271f]"
                  )}
                >
                  {category.name}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/products"
              aria-label="Browse and search catalog"
              className={cn(
                buttonVariants({ variant: "ghost", size: "icon" }),
                "hidden text-[#625a4d] hover:bg-[#eeeae2] hover:text-[#29271f] sm:inline-flex"
              )}
            >
              <Search className="size-4" />
            </Link>

            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-[#39362f] hover:bg-[#eeeae2] lg:hidden"
                    aria-label="Open navigation menu"
                  />
                }
              >
                <Menu className="size-5" />
              </SheetTrigger>

              <SheetContent
                side="right"
                className="w-[300px] border-l-[#e5e0d7] bg-[#faf9f6] sm:w-[360px]"
              >
                <SheetHeader className="border-b border-[#e5e0d7] pb-5">
                  <SheetTitle className="text-left font-serif text-2xl font-normal text-[#302d27]">
                    A Collection
                  </SheetTitle>
                </SheetHeader>

                <nav className="mt-7 flex flex-col gap-1">
                  {[
                    { name: "Home", href: "/" },
                    { name: "All footwear", href: "/products" },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "px-3 py-3 text-sm transition-colors",
                        pathname === item.href
                          ? "bg-[#eeeae2] text-[#8c7658]"
                          : "text-[#625a4d] hover:bg-[#f1eee8]"
                      )}
                    >
                      {item.name}
                    </Link>
                  ))}

                  <p className="mb-2 mt-7 px-3 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#9a8060]">
                    Collections
                  </p>

                  {visibleCategories.map((category) => {
                    const href = `/categories/${category.slug}`;

                    return (
                      <Link
                        key={category.publicId}
                        href={href}
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          "px-3 py-3 text-sm transition-colors",
                          pathname === href
                            ? "bg-[#eeeae2] text-[#8c7658]"
                            : "text-[#625a4d] hover:bg-[#f1eee8]"
                        )}
                      >
                        {category.name}
                      </Link>
                    );
                  })}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
    </>
  );
}