import { cookies } from "next/headers";
import { connectToDatabase } from "@/lib/db/mongodb";
import {
  ACCESS_TOKEN_TTL_SECONDS,
  verifyAdminAccessToken,
} from "@/lib/auth/token";
import {
  ForbiddenError,
  UnauthorizedError,
} from "@/lib/server/errors/app-error";
import {
  AdminModel,
  type AdminDocument,
} from "@/server/models/admin.model";

export const ADMIN_AUTH_COOKIE_NAME = "atelier_admin_token";

export function getAuthCookieOptions(maxAge = ACCESS_TOKEN_TTL_SECONDS) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export async function setAdminAuthCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_AUTH_COOKIE_NAME, token, getAuthCookieOptions());
}

export async function clearAdminAuthCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_AUTH_COOKIE_NAME, "", getAuthCookieOptions(0));
}

export async function requireAdminAuth(): Promise<AdminDocument> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_AUTH_COOKIE_NAME)?.value;

  if (!token) {
    throw new UnauthorizedError(
      "Authentication required. Please sign in.",
      "UNAUTHENTICATED"
    );
  }

  const claims = await verifyAdminAccessToken(token);

  await connectToDatabase();
  const admin = await AdminModel.findOne({ publicId: claims.sub }).exec();

  if (!admin) {
    throw new UnauthorizedError(
      "Administrator account no longer exists.",
      "ADMIN_NOT_FOUND"
    );
  }

  if (!admin.isActive) {
    throw new ForbiddenError(
      "Administrator account is inactive.",
      "ADMIN_INACTIVE"
    );
  }

  if (admin.role !== "admin") {
    throw new ForbiddenError(
      "Insufficient administrative privileges.",
      "FORBIDDEN"
    );
  }

  return admin;
}
