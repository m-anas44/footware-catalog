import { loginSchema } from "@/features/auth/schemas/auth-schema";
import { apiSuccess, handleApiError } from "@/lib/server/errors/app-error";
import { assertCsrfProtection } from "@/lib/server/middleware/csrf";
import {
  assertLoginRateLimit,
  getClientIp,
  resetLoginRateLimit,
} from "@/lib/server/middleware/rate-limit";
import { parseJsonBody } from "@/lib/server/utils/request";
import { authService } from "@/server/services/auth.service";

export async function POST(request: Request) {
  try {
    assertCsrfProtection(request);

    const clientIp = getClientIp(request);
    assertLoginRateLimit(`login:${clientIp}`);

    const rawBody = await parseJsonBody(request);
    const parsed = loginSchema.parse(rawBody);

    const admin = await authService.login(parsed.email, parsed.password);
    resetLoginRateLimit(`login:${clientIp}`);

    return apiSuccess(
      request,
      { admin },
      "Signed in successfully.",
      { status: 200 }
    );
  } catch (error) {
    return handleApiError(request, error);
  }
}
