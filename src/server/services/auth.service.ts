import { verifyPassword } from "@/lib/auth/password";
import {
  clearAdminAuthCookie,
  setAdminAuthCookie,
} from "@/lib/auth/session";
import { signAdminAccessToken } from "@/lib/auth/token";
import {
  ForbiddenError,
  UnauthorizedError,
} from "@/lib/server/errors/app-error";
import { adminRepository } from "@/server/repositories/admin.repository";
import { serializeAdmin } from "@/server/serializers";
import type { AdminDocument } from "@/server/models/admin.model";
import type { AdminUserDTO } from "@/types/api";

export const authService = {
  async login(email: string, plainPassword: string): Promise<AdminUserDTO> {
    const admin = await adminRepository.findByEmailWithPassword(email);

    if (!admin) {
      throw new UnauthorizedError(
        "Invalid email or password.",
        "INVALID_CREDENTIALS"
      );
    }

    const passwordValid = await verifyPassword(
      admin.passwordHash,
      plainPassword
    );
    if (!passwordValid) {
      throw new UnauthorizedError(
        "Invalid email or password.",
        "INVALID_CREDENTIALS"
      );
    }

    if (!admin.isActive) {
      throw new ForbiddenError(
        "This administrator account is inactive.",
        "ADMIN_INACTIVE"
      );
    }

    if (admin.role !== "admin") {
      throw new ForbiddenError(
        "Insufficient administrative privileges.",
        "FORBIDDEN"
      );
    }

    const token = await signAdminAccessToken({
      sub: admin.publicId,
      role: admin.role,
    });

    await setAdminAuthCookie(token);
    return serializeAdmin(admin);
  },

  async logout(): Promise<void> {
    await clearAdminAuthCookie();
  },

  getCurrentAdmin(admin: AdminDocument): AdminUserDTO {
    return serializeAdmin(admin);
  },
};
