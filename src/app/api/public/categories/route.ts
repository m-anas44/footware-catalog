import { connection } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/server/errors/app-error";
import { categoryService } from "@/server/services/category.service";

export async function GET(request: Request) {
  try {
    await connection();
    const categories = await categoryService.listPublicCategories();
    return apiSuccess(
      request,
      { categories },
      "Visible categories retrieved successfully."
    );
  } catch (error) {
    return handleApiError(request, error);
  }
}
