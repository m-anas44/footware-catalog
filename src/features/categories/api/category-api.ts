import { apiClient } from "@/lib/api/axios";
import type { CategoryFormValues } from "@/features/categories/types";
import type { ApiResponse, CategoryDTO } from "@/types/api";

export const categoryApi = {
  async listPublicCategories(): Promise<CategoryDTO[]> {
    const response = await apiClient.get<
      ApiResponse<{ categories: CategoryDTO[] }>
    >("/public/categories");
    return response.data.data.categories;
  },

  async listAdminCategories(search?: string): Promise<CategoryDTO[]> {
    const response = await apiClient.get<
      ApiResponse<{ categories: CategoryDTO[] }>
    >("/admin/categories", {
      params: search?.trim() ? { search: search.trim() } : undefined,
    });
    return response.data.data.categories;
  },

  async getAdminCategory(publicId: string): Promise<CategoryDTO> {
    const response = await apiClient.get<
      ApiResponse<{ category: CategoryDTO }>
    >(`/admin/categories/${publicId}`);
    return response.data.data.category;
  },

  async createCategory(values: CategoryFormValues): Promise<CategoryDTO> {
    const response = await apiClient.post<
      ApiResponse<{ category: CategoryDTO }>
    >("/admin/categories", values);
    return response.data.data.category;
  },

  async updateCategory(
    publicId: string,
    values: Partial<CategoryFormValues>
  ): Promise<CategoryDTO> {
    const response = await apiClient.patch<
      ApiResponse<{ category: CategoryDTO }>
    >(`/admin/categories/${publicId}`, values);
    return response.data.data.category;
  },

  async deleteCategory(publicId: string): Promise<void> {
    await apiClient.delete<ApiResponse<null>>(
      `/admin/categories/${publicId}`
    );
  },
};
