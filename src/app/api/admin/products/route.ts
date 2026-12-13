import {
  adminProductQuerySchema,
  productSchema,
} from "@/features/products/schemas/product-schema";
import { requireAdminAuth } from "@/lib/auth/session";
import { apiSuccess, handleApiError } from "@/lib/server/errors/app-error";
import { assertCsrfProtection } from "@/lib/server/middleware/csrf";
import { parseJsonBody } from "@/lib/server/utils/request";
import { productService } from "@/server/services/product.service";

export async function GET(request: Request) {
  try {
    await requireAdminAuth();

    const { searchParams } = new URL(request.url);
    const parsedQuery = adminProductQuerySchema.parse({
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
      search: searchParams.get("search") ?? undefined,
      categoryId: searchParams.get("categoryId") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      sortBy: searchParams.get("sortBy") ?? undefined,
      sortOrder: searchParams.get("sortOrder") ?? undefined,
    });

    const result = await productService.listAdminProducts({
      page: parsedQuery.page,
      limit: parsedQuery.limit,
      search: parsedQuery.search,
      categoryPublicId: parsedQuery.categoryId,
      status: parsedQuery.status,
      sortBy: parsedQuery.sortBy,
      sortOrder: parsedQuery.sortOrder,
    });

    return apiSuccess(
      request,
      { products: result.items },
      "Products retrieved successfully.",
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

export async function POST(request: Request) {
  try {
    assertCsrfProtection(request);
    await requireAdminAuth();

    const rawBody = await parseJsonBody(request);
    const parsed = productSchema.parse(rawBody);

    const product = await productService.createProduct({
      name: parsed.name,
      slug: parsed.slug,
      categoryPublicId: parsed.categoryPublicId,
      description: parsed.description || undefined,
      pairPrice: parsed.pairPrice,
      dozenDealEnabled: parsed.dozenDealEnabled,
      dozenDealPrice: parsed.dozenDealPrice,
      status: parsed.status,
      colors: parsed.colors,
      sizes: parsed.sizes,
      images: parsed.images,
    });

    return apiSuccess(
      request,
      { product },
      "Product created successfully.",
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(request, error);
  }
}
