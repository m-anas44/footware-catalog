import { requireAdminAuth } from "@/lib/auth/session";
import { apiSuccess, handleApiError } from "@/lib/server/errors/app-error";
import { authService } from "@/server/services/auth.service";

export async function GET(request: Request) {
  try {
    const admin = await requireAdminAuth();
    const adminDto = authService.getCurrentAdmin(admin);
    return apiSuccess(
      request,
      { admin: adminDto },
      "Administrator session retrieved."
    );
  } catch (error) {
    return handleApiError(request, error);
  }
}
