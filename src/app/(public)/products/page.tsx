import type { Metadata } from "next";
import { PublicCatalogBrowser } from "@/features/products/components/public-catalog-browser";

export const metadata: Metadata = {
  title: "All Footwear",
  description: "Browse and search the complete footwear product catalog.",
};

export default function ProductsPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="space-y-1.5 border-b border-border pb-6">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          All Footwear
        </h1>
        <p className="text-sm text-muted-foreground">
          Browse by category or search by product name or color.
        </p>
      </div>

      <PublicCatalogBrowser />
    </div>
  );
}
