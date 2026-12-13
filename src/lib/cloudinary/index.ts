import { v2 as cloudinary } from "cloudinary";
import { getCloudinaryEnv } from "@/lib/server/env";
import { AppError } from "@/lib/server/errors/app-error";

export const CLOUDINARY_PRODUCTS_FOLDER = "factory-catalog/products";

function getConfiguredCloudinary() {
  const env = getCloudinaryEnv();
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return { client: cloudinary, env };
}

export interface CloudinaryUploadResult {
  publicId: string;
  secureUrl: string;
}

export function buildCategoryMediaFolder(categorySlug?: string): string {
  const sanitized = categorySlug
    ?.toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]/g, "");
  return sanitized
    ? `${CLOUDINARY_PRODUCTS_FOLDER}/${sanitized}`
    : `${CLOUDINARY_PRODUCTS_FOLDER}/uncategorized`;
}

export async function uploadProductImageBuffer(
  buffer: Buffer,
  filenameId: string,
  categorySlug?: string
): Promise<CloudinaryUploadResult> {
  const { client, env } = getConfiguredCloudinary();
  const targetFolder = buildCategoryMediaFolder(categorySlug);

  return new Promise<CloudinaryUploadResult>((resolve, reject) => {
    const stream = client.uploader.upload_stream(
      {
        cloud_name: env.CLOUDINARY_CLOUD_NAME,
        api_key: env.CLOUDINARY_API_KEY,
        api_secret: env.CLOUDINARY_API_SECRET,
        folder: targetFolder,
        asset_folder: targetFolder,
        public_id: filenameId,
        resource_type: "image",
        overwrite: false,
        unique_filename: false,
      },
      (error, result) => {
        if (error || !result) {
          const message =
            error?.message ?? "No upload result returned from Cloudinary.";
          console.error("[CLOUDINARY] Upload error:", message);
          reject(
            new AppError(
              `Failed to upload image to media storage: ${message}`,
              502,
              "MEDIA_UPLOAD_FAILED"
            )
          );
          return;
        }
        resolve({
          publicId: result.public_id,
          secureUrl: result.secure_url,
        });
      }
    );

    stream.end(buffer);
  });
}

export async function verifyCloudinaryImageAsset(
  publicId: string
): Promise<CloudinaryUploadResult | null> {
  const { client, env } = getConfiguredCloudinary();
  try {
    const resource = await client.api.resource(publicId, {
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
      resource_type: "image",
    });
    if (resource?.public_id && resource?.secure_url) {
      return {
        publicId: String(resource.public_id),
        secureUrl: String(resource.secure_url),
      };
    }
  } catch {
    // Fallback to Upload API explicit check if Admin API is rate-limited or restricted
  }

  try {
    const explicit = await client.uploader.explicit(publicId, {
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
      type: "upload",
      resource_type: "image",
    });
    if (!explicit?.public_id || !explicit?.secure_url) {
      return null;
    }
    return {
      publicId: String(explicit.public_id),
      secureUrl: String(explicit.secure_url),
    };
  } catch {
    return null;
  }
}

export async function deleteCloudinaryImage(publicId: string): Promise<boolean> {
  const { client } = getConfiguredCloudinary();
  try {
    const result = await client.uploader.destroy(publicId, {
      resource_type: "image",
      invalidate: true,
    });
    return result?.result === "ok" || result?.result === "not found";
  } catch (error) {
    console.error(
      `[CLOUDINARY] Failed to delete asset ${publicId}:`,
      error instanceof Error ? error.message : "Unknown error"
    );
    return false;
  }
}
