import { apiClient } from "@/lib/api/axios";
import type { ProductFormValues } from "@/features/products/types";
import type {
  AdminOverviewDTO,
  ApiResponse,
  PaginationMeta,
  ProductDTO,
} from "@/types/api";

export interface AdminProductListParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  status?: "draft" | "published";
  sortBy?: "createdAt" | "updatedAt" | "name";
  sortOrder?: "asc" | "desc";
}

export interface PublicProductListParams {
  page?: number;
  limit?: number;
  search?: string;
  categorySlug?: string;
  categoryId?: string;
}

export interface ProductListResult {
  products: ProductDTO[];
  pagination?: PaginationMeta;
}

export interface UploadedProductImage {
  publicId: string;
  secureUrl: string;
}

export const productApi = {
  async listPublicProducts(
    params?: PublicProductListParams
  ): Promise<ProductListResult> {
    const response = await apiClient.get<
      ApiResponse<{ products: ProductDTO[] }>
    >("/public/products", { params });
    return {
      products: response.data.data.products,
      pagination: response.data.metadata.pagination,
    };
  },

  async getPublicProductBySlug(slug: string): Promise<ProductDTO> {
    const response = await apiClient.get<ApiResponse<{ product: ProductDTO }>>(
      `/public/products/${slug}`
    );
    return response.data.data.product;
  },

  async listAdminProducts(
    params?: AdminProductListParams
  ): Promise<ProductListResult> {
    const response = await apiClient.get<
      ApiResponse<{ products: ProductDTO[] }>
    >("/admin/products", { params });
    return {
      products: response.data.data.products,
      pagination: response.data.metadata.pagination,
    };
  },

  async getAdminProduct(publicId: string): Promise<ProductDTO> {
    const response = await apiClient.get<ApiResponse<{ product: ProductDTO }>>(
      `/admin/products/${publicId}`
    );
    return response.data.data.product;
  },

  async createProduct(values: ProductFormValues): Promise<ProductDTO> {
    const response = await apiClient.post<ApiResponse<{ product: ProductDTO }>>(
      "/admin/products",
      values
    );
    return response.data.data.product;
  },

  async updateProduct(
    publicId: string,
    values: Partial<ProductFormValues>
  ): Promise<ProductDTO> {
    const response = await apiClient.patch<
      ApiResponse<{ product: ProductDTO }>
    >(`/admin/products/${publicId}`, values);
    return response.data.data.product;
  },

  async deleteProduct(publicId: string): Promise<void> {
    await apiClient.delete<ApiResponse<null>>(`/admin/products/${publicId}`);
  },

  async getAdminOverview(): Promise<AdminOverviewDTO> {
    const response = await apiClient.get<ApiResponse<AdminOverviewDTO>>(
      "/admin/overview"
    );
    return response.data.data;
  },

  async uploadImages(
    files: File[],
    categoryPublicId?: string
  ): Promise<UploadedProductImage[]> {
    const formData = new FormData();
    if (categoryPublicId) {
      formData.append("categoryPublicId", categoryPublicId);
    }
    for (const file of files) {
      formData.append("files", file);
    }
    const response = await apiClient.post<
      ApiResponse<{ images: UploadedProductImage[] }>
    >("/admin/products/upload", formData, { timeout: 120000 });
    return response.data.data.images;
  },
};
