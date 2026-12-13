import { requireAdminAuth } from "@/lib/auth/session";
import { apiSuccess, handleApiError } from "@/lib/server/errors/app-error";
import { productService } from "@/server/services/product.service";

export async function GET(request: Request) {
  try {
    await requireAdminAuth();
    const overview = await productService.getAdminOverview();
    return apiSuccess(
      request,
      overview,
      "Admin overview retrieved successfully."
    );
  } catch (error) {
    return handleApiError(request, error);
  }
}
