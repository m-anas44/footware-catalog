import { apiSuccess, handleApiError } from "@/lib/server/errors/app-error";
import { assertCsrfProtection } from "@/lib/server/middleware/csrf";
import { authService } from "@/server/services/auth.service";

export async function POST(request: Request) {
  try {
    assertCsrfProtection(request);
    await authService.logout();
    return apiSuccess(request, null, "Signed out successfully.");
  } catch (error) {
    return handleApiError(request, error);
  }
}
