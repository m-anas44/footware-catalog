import {
  productPublicIdSchema,
  updateProductSchema,
} from "@/features/products/schemas/product-schema";
import { requireAdminAuth } from "@/lib/auth/session";
import { apiSuccess, handleApiError } from "@/lib/server/errors/app-error";
import { assertCsrfProtection } from "@/lib/server/middleware/csrf";
import { parseJsonBody } from "@/lib/server/utils/request";
import { productService } from "@/server/services/product.service";

export async function GET(
  request: Request,
  context: RouteContext<"/api/admin/products/[publicId]">
) {
  try {
    await requireAdminAuth();
    const { publicId: rawPublicId } = await context.params;
    const publicId = productPublicIdSchema.parse(rawPublicId);

    const product = await productService.getAdminProductByPublicId(publicId);
    return apiSuccess(request, { product }, "Product retrieved successfully.");
  } catch (error) {
    return handleApiError(request, error);
  }
}

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/admin/products/[publicId]">
) {
  try {
    assertCsrfProtection(request);
    await requireAdminAuth();

    const { publicId: rawPublicId } = await context.params;
    const publicId = productPublicIdSchema.parse(rawPublicId);

    const rawBody = await parseJsonBody(request);
    const parsed = updateProductSchema.parse(rawBody);

    const product = await productService.updateProduct(publicId, parsed);
    return apiSuccess(request, { product }, "Product updated successfully.");
  } catch (error) {
    return handleApiError(request, error);
  }
}

export async function DELETE(
  request: Request,
  context: RouteContext<"/api/admin/products/[publicId]">
) {
  try {
    assertCsrfProtection(request);
    await requireAdminAuth();

    const { publicId: rawPublicId } = await context.params;
    const publicId = productPublicIdSchema.parse(rawPublicId);

    await productService.deleteProduct(publicId);
    return apiSuccess(request, null, "Product deleted successfully.");
  } catch (error) {
    return handleApiError(request, error);
  }
}
