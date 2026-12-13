import { apiClient } from "@/lib/api/axios";
import type { LoginSchemaInput } from "@/features/auth/schemas/auth-schema";
import type { AdminUserDTO, ApiResponse } from "@/types/api";

export const authApi = {
  async login(credentials: LoginSchemaInput): Promise<AdminUserDTO> {
    const response = await apiClient.post<ApiResponse<{ admin: AdminUserDTO }>>(
      "/auth/login",
      credentials
    );
    return response.data.data.admin;
  },

  async logout(): Promise<void> {
    await apiClient.post<ApiResponse<null>>("/auth/logout");
  },

  async getMe(): Promise<AdminUserDTO> {
    const response = await apiClient.get<ApiResponse<{ admin: AdminUserDTO }>>(
      "/auth/me"
    );
    return response.data.data.admin;
  },
};
