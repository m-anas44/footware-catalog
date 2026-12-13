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
import type { CategoryFormValues } from "@/features/categories/types";
import { productApi } from "@/features/products/api/product-api";
import type { ProductFormValues } from "@/features/products/types";
import type { Category, Product } from "@/types";

interface AdminCatalogContextValue {
  categories: Category[];
  isCategoriesLoading: boolean;
  categoriesError: string | null;
  refreshCategories: () => Promise<void>;
  getCategoryByPublicId: (publicId: string) => Category | undefined;
  createCategory: (values: CategoryFormValues) => Promise<Category>;
  updateCategory: (
    publicId: string,
    values: Partial<CategoryFormValues>
  ) => Promise<Category>;
  deleteCategory: (publicId: string) => Promise<void>;
  toggleCategoryVisibility: (category: Category) => Promise<Category>;
  createProduct: (values: ProductFormValues) => Promise<Product>;
  updateProduct: (
    publicId: string,
    values: Partial<ProductFormValues>
  ) => Promise<Product>;
  deleteProduct: (publicId: string) => Promise<void>;
  toggleProductStatus: (product: Product) => Promise<Product>;
}

const AdminCatalogContext = createContext<AdminCatalogContextValue | null>(
  null
);

export function AdminCatalogProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isCategoriesLoading, setIsCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);

  const refreshCategories = useCallback(async () => {
    setIsCategoriesLoading(true);
    setCategoriesError(null);
    try {
      const items = await categoryApi.listAdminCategories();
      setCategories(items);
    } catch (err) {
      setCategoriesError(
        err instanceof Error ? err.message : "Failed to load categories."
      );
    } finally {
      setIsCategoriesLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    categoryApi
      .listAdminCategories()
      .then((items) => {
        if (!active) return;
        setCategories(items);
        setCategoriesError(null);
      })
      .catch((err) => {
        if (!active) return;
        setCategoriesError(
          err instanceof Error ? err.message : "Failed to load categories."
        );
      })
      .finally(() => {
        if (active) setIsCategoriesLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const getCategoryByPublicId = useCallback(
    (publicId: string) => categories.find((c) => c.publicId === publicId),
    [categories]
  );

  const createCategory = useCallback(
    async (values: CategoryFormValues): Promise<Category> => {
      const created = await categoryApi.createCategory(values);
      setCategories((prev) => [...prev, created]);
      return created;
    },
    []
  );

  const updateCategory = useCallback(
    async (
      publicId: string,
      values: Partial<CategoryFormValues>
    ): Promise<Category> => {
      const updated = await categoryApi.updateCategory(publicId, values);
      setCategories((prev) =>
        prev.map((c) => (c.publicId === publicId ? updated : c))
      );
      return updated;
    },
    []
  );

  const deleteCategory = useCallback(async (publicId: string): Promise<void> => {
    await categoryApi.deleteCategory(publicId);
    setCategories((prev) => prev.filter((c) => c.publicId !== publicId));
  }, []);

  const toggleCategoryVisibility = useCallback(
    async (category: Category): Promise<Category> => {
      const updated = await categoryApi.updateCategory(category.publicId, {
        isVisible: !category.isVisible,
      });
      setCategories((prev) =>
        prev.map((c) => (c.publicId === category.publicId ? updated : c))
      );
      return updated;
    },
    []
  );

  const createProduct = useCallback(
    async (values: ProductFormValues): Promise<Product> => {
      return productApi.createProduct(values);
    },
    []
  );

  const updateProduct = useCallback(
    async (
      publicId: string,
      values: Partial<ProductFormValues>
    ): Promise<Product> => {
      return productApi.updateProduct(publicId, values);
    },
    []
  );

  const deleteProduct = useCallback(async (publicId: string): Promise<void> => {
    await productApi.deleteProduct(publicId);
  }, []);

  const toggleProductStatus = useCallback(
    async (product: Product): Promise<Product> => {
      const nextStatus = product.status === "published" ? "draft" : "published";
      return productApi.updateProduct(product.publicId, { status: nextStatus });
    },
    []
  );

  const value = useMemo<AdminCatalogContextValue>(
    () => ({
      categories,
      isCategoriesLoading,
      categoriesError,
      refreshCategories,
      getCategoryByPublicId,
      createCategory,
      updateCategory,
      deleteCategory,
      toggleCategoryVisibility,
      createProduct,
      updateProduct,
      deleteProduct,
      toggleProductStatus,
    }),
    [
      categories,
      isCategoriesLoading,
      categoriesError,
      refreshCategories,
      getCategoryByPublicId,
      createCategory,
      updateCategory,
      deleteCategory,
      toggleCategoryVisibility,
      createProduct,
      updateProduct,
      deleteProduct,
      toggleProductStatus,
    ]
  );

  return (
    <AdminCatalogContext.Provider value={value}>
      {children}
    </AdminCatalogContext.Provider>
  );
}

export function useAdminCatalog(): AdminCatalogContextValue {
  const ctx = useContext(AdminCatalogContext);
  if (!ctx) {
    throw new Error(
      "useAdminCatalog must be used within an AdminCatalogProvider."
    );
  }
  return ctx;
}
