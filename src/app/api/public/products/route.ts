import { connection } from "next/server";
import { publicProductQuerySchema } from "@/features/products/schemas/product-schema";
import { apiSuccess, handleApiError } from "@/lib/server/errors/app-error";
import { productService } from "@/server/services/product.service";

export async function GET(request: Request) {
  try {
    await connection();
    const { searchParams } = new URL(request.url);
    const parsedQuery = publicProductQuerySchema.parse({
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
      search: searchParams.get("search") ?? undefined,
      categorySlug: searchParams.get("categorySlug") ?? undefined,
      categoryId: searchParams.get("categoryId") ?? undefined,
    });

    const result = await productService.listPublicProducts({
      page: parsedQuery.page,
      limit: parsedQuery.limit,
      search: parsedQuery.search,
      categorySlug: parsedQuery.categorySlug,
      categoryPublicId: parsedQuery.categoryId,
    });

    return apiSuccess(
      request,
      { products: result.items },
      "Published products retrieved successfully.",
      {
        metadata: {
          pagination: result.pagination,
        },
      }
    );
  } catch (error) {
    return handleApiError(request, error);
  }
}
