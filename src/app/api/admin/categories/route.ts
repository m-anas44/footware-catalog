import { z } from "zod";
import { categorySchema } from "@/features/categories/schemas/category-schema";
import { requireAdminAuth } from "@/lib/auth/session";
import { apiSuccess, handleApiError } from "@/lib/server/errors/app-error";
import { assertCsrfProtection } from "@/lib/server/middleware/csrf";
import { parseJsonBody } from "@/lib/server/utils/request";
import { categoryService } from "@/server/services/category.service";

const listQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
});

export async function GET(request: Request) {
  try {
    await requireAdminAuth();
    const { searchParams } = new URL(request.url);
    const query = listQuerySchema.parse({
      search: searchParams.get("search") ?? undefined,
    });

    const categories = await categoryService.listAdminCategories(query.search);
    return apiSuccess(
      request,
      { categories },
      "Categories retrieved successfully."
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
    const parsed = categorySchema.parse(rawBody);

    const category = await categoryService.createCategory({
      name: parsed.name,
      slug: parsed.slug,
      description: parsed.description || undefined,
      isVisible: parsed.isVisible,
    });

    return apiSuccess(
      request,
      { category },
      "Category created successfully.",
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(request, error);
  }
}
