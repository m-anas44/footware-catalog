import {
  categoryPublicIdSchema,
  updateCategorySchema,
} from "@/features/categories/schemas/category-schema";
import { requireAdminAuth } from "@/lib/auth/session";
import { apiSuccess, handleApiError } from "@/lib/server/errors/app-error";
import { assertCsrfProtection } from "@/lib/server/middleware/csrf";
import { parseJsonBody } from "@/lib/server/utils/request";
import { categoryService } from "@/server/services/category.service";

export async function GET(
  request: Request,
  context: RouteContext<"/api/admin/categories/[publicId]">
) {
  try {
    await requireAdminAuth();
    const { publicId: rawPublicId } = await context.params;
    const publicId = categoryPublicIdSchema.parse(rawPublicId);

    const category = await categoryService.getAdminCategoryByPublicId(publicId);
    return apiSuccess(
      request,
      { category },
      "Category retrieved successfully."
    );
  } catch (error) {
    return handleApiError(request, error);
  }
}

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/admin/categories/[publicId]">
) {
  try {
    assertCsrfProtection(request);
    await requireAdminAuth();

    const { publicId: rawPublicId } = await context.params;
    const publicId = categoryPublicIdSchema.parse(rawPublicId);

    const rawBody = await parseJsonBody(request);
    const parsed = updateCategorySchema.parse(rawBody);

    const category = await categoryService.updateCategory(publicId, parsed);
    return apiSuccess(
      request,
      { category },
      "Category updated successfully."
    );
  } catch (error) {
    return handleApiError(request, error);
  }
}

export async function DELETE(
  request: Request,
  context: RouteContext<"/api/admin/categories/[publicId]">
) {
  try {
    assertCsrfProtection(request);
    await requireAdminAuth();

    const { publicId: rawPublicId } = await context.params;
    const publicId = categoryPublicIdSchema.parse(rawPublicId);

    await categoryService.deleteCategory(publicId);
    return apiSuccess(request, null, "Category deleted successfully.");
  } catch (error) {
    return handleApiError(request, error);
  }
}
