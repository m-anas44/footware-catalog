import { SignJWT, jwtVerify } from "jose";
import { getJwtEnv } from "@/lib/server/env";
import { UnauthorizedError } from "@/lib/server/errors/app-error";

export const ACCESS_TOKEN_TTL_SECONDS = 24 * 60 * 60; // 1 day
const JWT_ALGORITHM = "HS256";

export interface AccessTokenClaims {
  sub: string;
  role: "admin";
}

function getSecretKey(): Uint8Array {
  const { JWT_SECRET } = getJwtEnv();
  return new TextEncoder().encode(JWT_SECRET);
}

export async function signAdminAccessToken(
  claims: AccessTokenClaims
): Promise<string> {
  const { JWT_ISSUER, JWT_AUDIENCE } = getJwtEnv();
  const secretKey = getSecretKey();

  return new SignJWT({ role: claims.role })
    .setProtectedHeader({ alg: JWT_ALGORITHM, typ: "JWT" })
    .setSubject(claims.sub)
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_TTL_SECONDS}s`)
    .sign(secretKey);
}

export async function verifyAdminAccessToken(
  token: string
): Promise<AccessTokenClaims> {
  if (!token || typeof token !== "string") {
    throw new UnauthorizedError("Missing access token.", "INVALID_TOKEN");
  }

  const { JWT_ISSUER, JWT_AUDIENCE } = getJwtEnv();
  const secretKey = getSecretKey();

  try {
    const { payload } = await jwtVerify(token, secretKey, {
      algorithms: [JWT_ALGORITHM],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });

    if (
      typeof payload.sub !== "string" ||
      !payload.sub ||
      payload.role !== "admin"
    ) {
      throw new UnauthorizedError("Invalid token claims.", "INVALID_TOKEN");
    }

    return {
      sub: payload.sub,
      role: "admin",
    };
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      throw error;
    }
    throw new UnauthorizedError(
      "Authentication session is invalid or has expired.",
      "TOKEN_EXPIRED_OR_INVALID"
    );
  }
}
