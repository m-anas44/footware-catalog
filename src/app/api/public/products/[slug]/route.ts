import { connection } from "next/server";
import { slugParamSchema } from "@/features/products/schemas/product-schema";
import { apiSuccess, handleApiError } from "@/lib/server/errors/app-error";
import { productService } from "@/server/services/product.service";

export async function GET(
  request: Request,
  context: RouteContext<"/api/public/products/[slug]">
) {
  try {
    await connection();
    const { slug: rawSlug } = await context.params;
    const slug = slugParamSchema.parse(rawSlug);

    const product = await productService.getPublicProductBySlug(slug);
    return apiSuccess(request, { product }, "Product retrieved successfully.");
  } catch (error) {
    return handleApiError(request, error);
  }
}
