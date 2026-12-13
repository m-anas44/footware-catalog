"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { categoryApi } from "@/features/categories/api/category-api";
import { productApi } from "@/features/products/api/product-api";
import type { Category, Product } from "@/types";

interface PublicCatalogContextValue {
  visibleCategories: Category[];
  publicProducts: Product[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  getCategoryByPublicId: (publicId: string) => Category | undefined;
  getCategoryBySlug: (slug: string) => Category | undefined;
  getProductBySlug: (slug: string) => Product | undefined;
}

const PublicCatalogContext = createContext<PublicCatalogContextValue | null>(
  null
);

export function PublicCatalogProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [visibleCategories, setVisibleCategories] = useState<Category[]>([]);
  const [publicProducts, setPublicProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCatalog = useCallback(async () => {
    const [categories, productResult] = await Promise.all([
      categoryApi.listPublicCategories(),
      productApi.listPublicProducts({ limit: 100 }),
    ]);
    return { categories, products: productResult.products };
  }, []);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await loadCatalog();
      setVisibleCategories(data.categories);
      setPublicProducts(data.products);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load catalog data."
      );
    } finally {
      setIsLoading(false);
    }
  }, [loadCatalog]);

  useEffect(() => {
    let active = true;
    loadCatalog()
      .then((data) => {
        if (!active) return;
        setVisibleCategories(data.categories);
        setPublicProducts(data.products);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load catalog data."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadCatalog]);

  const getCategoryByPublicId = useCallback(
    (publicId: string) =>
      visibleCategories.find((c) => c.publicId === publicId),
    [visibleCategories]
  );

  const getCategoryBySlug = useCallback(
    (slug: string) => visibleCategories.find((c) => c.slug === slug),
    [visibleCategories]
  );

  const getProductBySlug = useCallback(
    (slug: string) => publicProducts.find((p) => p.slug === slug),
    [publicProducts]
  );

  const value = useMemo<PublicCatalogContextValue>(
    () => ({
      visibleCategories,
      publicProducts,
      isLoading,
      error,
      refresh,
      getCategoryByPublicId,
      getCategoryBySlug,
      getProductBySlug,
    }),
    [
      visibleCategories,
      publicProducts,
      isLoading,
      error,
      refresh,
      getCategoryByPublicId,
      getCategoryBySlug,
      getProductBySlug,
    ]
  );

  return (
    <PublicCatalogContext.Provider value={value}>
      {children}
    </PublicCatalogContext.Provider>
  );
}

export function usePublicCatalog(): PublicCatalogContextValue {
  const ctx = useContext(PublicCatalogContext);
  if (!ctx) {
    throw new Error(
      "usePublicCatalog must be used within a PublicCatalogProvider."
    );
  }
  return ctx;
}
