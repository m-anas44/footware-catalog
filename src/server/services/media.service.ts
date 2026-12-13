import {
  CLOUDINARY_PRODUCTS_FOLDER,
  deleteCloudinaryImage,
  uploadProductImageBuffer,
  verifyCloudinaryImageAsset,
} from "@/lib/cloudinary";
import {
  AppError,
  BadRequestError,
  ValidationError,
} from "@/lib/server/errors/app-error";
import { generatePublicId } from "@/lib/server/utils/id";
import { categoryRepository } from "@/server/repositories/category.repository";
import { productRepository } from "@/server/repositories/product.repository";
import type { ProductImageDTO } from "@/types/api";

export const MAX_IMAGE_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
export const MAX_UPLOAD_FILES_PER_REQUEST = 10;

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export function matchesImageMagicBytes(
  buffer: Buffer,
  mimeType: string
): boolean {
  if (buffer.length < 12) return false;

  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimeType === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }

  if (mimeType === "image/webp") {
    const riff = buffer.subarray(0, 4).toString("ascii");
    const webp = buffer.subarray(8, 12).toString("ascii");
    return riff === "RIFF" && webp === "WEBP";
  }

  if (mimeType === "image/avif") {
    const ftyp = buffer.subarray(4, 8).toString("ascii");
    const brand = buffer.subarray(8, 12).toString("ascii");
    return (
      ftyp === "ftyp" &&
      (brand === "avif" || brand === "avis" || brand === "mif1")
    );
  }

  return false;
}

export interface UploadedImageResult {
  publicId: string;
  secureUrl: string;
}

export const mediaService = {
  async uploadFiles(
    files: File[],
    categoryPublicId?: string
  ): Promise<UploadedImageResult[]> {
    if (files.length === 0) {
      throw new BadRequestError(
        "At least one image file is required.",
        "NO_FILES_PROVIDED"
      );
    }

    if (files.length > MAX_UPLOAD_FILES_PER_REQUEST) {
      throw new BadRequestError(
        `Maximum ${MAX_UPLOAD_FILES_PER_REQUEST} files can be uploaded per request.`,
        "TOO_MANY_FILES"
      );
    }

    const categoryPromise = categoryPublicId
      ? categoryRepository.findByPublicId(categoryPublicId)
      : Promise.resolve(null);

    const validatedBuffersPromise = Promise.all(
      files.map(async (file) => {
        if (!ALLOWED_MIME_TYPES.has(file.type)) {
          throw new AppError(
            `Unsupported image type "${file.type || "unknown"}". Allowed formats: JPEG, PNG, WebP, AVIF.`,
            415,
            "UNSUPPORTED_MEDIA_TYPE"
          );
        }

        if (file.size === 0) {
          throw new BadRequestError(
            "Uploaded file cannot be empty.",
            "EMPTY_FILE"
          );
        }

        if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
          throw new AppError(
            `File "${file.name}" exceeds the 5MB size limit.`,
            413,
            "PAYLOAD_TOO_LARGE"
          );
        }

        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        if (!matchesImageMagicBytes(buffer, file.type)) {
          throw new AppError(
            `File "${file.name}" failed image content verification.`,
            415,
            "UNSUPPORTED_MEDIA_TYPE"
          );
        }

        return buffer;
      })
    );

    const [category, validatedBuffers] = await Promise.all([
      categoryPromise,
      validatedBuffersPromise,
    ]);

    const categorySlug = category?.slug;

    // Upload all validated images in parallel to minimize total upload latency
    const settled = await Promise.allSettled(
      validatedBuffers.map((buffer) => {
        const filenameId = generatePublicId("img");
        return uploadProductImageBuffer(buffer, filenameId, categorySlug);
      })
    );

    const succeeded: UploadedImageResult[] = [];
    let firstFailure: unknown = null;

    for (const outcome of settled) {
      if (outcome.status === "fulfilled") {
        succeeded.push(outcome.value);
      } else if (!firstFailure) {
        firstFailure = outcome.reason;
      }
    }

    if (firstFailure) {
      await Promise.allSettled(
        succeeded.map((asset) => deleteCloudinaryImage(asset.publicId))
      );
      throw firstFailure;
    }

    return succeeded;
  },

  async verifyAndNormalizeProductImages(
    incomingImages: ProductImageDTO[],
    existingImages: ProductImageDTO[] = []
  ): Promise<ProductImageDTO[]> {
    if (incomingImages.length === 0) {
      throw new ValidationError(
        "At least one product image is required.",
        undefined,
        "IMAGES_REQUIRED"
      );
    }

    const primaryCount = incomingImages.filter((img) => img.isPrimary).length;
    if (primaryCount !== 1) {
      throw new ValidationError(
        "Exactly one image must be selected as the primary image.",
        undefined,
        "PRIMARY_IMAGE_INVALID"
      );
    }

    const seenIds = new Set<string>();
    const existingMap = new Map(
      existingImages.map((img) => [img.publicId, img.secureUrl])
    );

    for (const image of incomingImages) {
      const trimmedPublicId = image.publicId.trim();

      if (seenIds.has(trimmedPublicId)) {
        throw new ValidationError(
          "Duplicate image identifiers are not allowed on a single product.",
          undefined,
          "DUPLICATE_PRODUCT_IMAGE"
        );
      }
      seenIds.add(trimmedPublicId);

      if (!trimmedPublicId.startsWith(`${CLOUDINARY_PRODUCTS_FOLDER}/`)) {
        throw new ValidationError(
          "Image identifier does not belong to the authorized catalog media folder.",
          undefined,
          "INVALID_IMAGE_REFERENCE"
        );
      }
    }

    return Promise.all(
      incomingImages.map(async (image) => {
        const trimmedPublicId = image.publicId.trim();
        const existingSecureUrl = existingMap.get(trimmedPublicId);

        if (existingSecureUrl) {
          return {
            publicId: trimmedPublicId,
            secureUrl: existingSecureUrl,
            alt: image.alt.trim(),
            isPrimary: image.isPrimary,
          };
        }

        const asset = await verifyCloudinaryImageAsset(trimmedPublicId);
        if (!asset) {
          throw new ValidationError(
            "One or more referenced product images could not be verified in media storage.",
            undefined,
            "IMAGE_ASSET_NOT_FOUND"
          );
        }

        return {
          publicId: asset.publicId,
          secureUrl: asset.secureUrl,
          alt: image.alt.trim(),
          isPrimary: image.isPrimary,
        };
      })
    );
  },

  async deleteUnusedCloudinaryAssets(
    candidatePublicIds: string[],
    excludeProductPublicId?: string
  ): Promise<{ deleted: string[]; failed: string[]; skippedReferenced: string[] }> {
    const deleted: string[] = [];
    const failed: string[] = [];
    const skippedReferenced: string[] = [];

    const uniqueIds = Array.from(new Set(candidatePublicIds)).filter((id) =>
      id.startsWith(`${CLOUDINARY_PRODUCTS_FOLDER}/`)
    );

    await Promise.all(
      uniqueIds.map(async (publicId) => {
        const stillReferenced =
          await productRepository.isImageReferencedByOtherProduct(
            publicId,
            excludeProductPublicId
          );

        if (stillReferenced) {
          skippedReferenced.push(publicId);
          return;
        }

        const ok = await deleteCloudinaryImage(publicId);
        if (ok) {
          deleted.push(publicId);
        } else {
          failed.push(publicId);
        }
      })
    );

    return { deleted, failed, skippedReferenced };
  },
};
