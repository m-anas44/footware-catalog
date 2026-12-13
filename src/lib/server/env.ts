import { z } from "zod";
import { AppError } from "@/lib/server/errors/app-error";

const mongoEnvSchema = z.object({
  MONGODB_URI: z.string().trim().min(1, "MONGODB_URI is required."),
});

const jwtEnvSchema = z.object({
  JWT_SECRET: z
    .string()
    .trim()
    .min(32, "JWT_SECRET must be at least 32 characters long."),
  JWT_ISSUER: z.string().trim().min(1, "JWT_ISSUER is required."),
  JWT_AUDIENCE: z.string().trim().min(1, "JWT_AUDIENCE is required."),
});

const cloudinaryEnvSchema = z.object({
  CLOUDINARY_CLOUD_NAME: z
    .string()
    .trim()
    .min(1, "CLOUDINARY_CLOUD_NAME is required."),
  CLOUDINARY_API_KEY: z
    .string()
    .trim()
    .min(1, "CLOUDINARY_API_KEY is required."),
  CLOUDINARY_API_SECRET: z
    .string()
    .trim()
    .min(1, "CLOUDINARY_API_SECRET is required."),
});

function parseEnv<T extends z.ZodTypeAny>(schema: T, label: string): z.infer<T> {
  const result = schema.safeParse(process.env);
  if (!result.success) {
    console.error(`[ENV] Missing or invalid ${label} configuration.`);
    throw new AppError(
      `Server configuration error: ${label} is not properly configured.`,
      500,
      "SERVER_CONFIG_ERROR"
    );
  }
  return result.data;
}

export function getMongoEnv() {
  return parseEnv(mongoEnvSchema, "MongoDB");
}

export function getJwtEnv() {
  return parseEnv(jwtEnvSchema, "JWT authentication");
}

export function getCloudinaryEnv() {
  return parseEnv(cloudinaryEnvSchema, "Cloudinary");
}

export function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
}
