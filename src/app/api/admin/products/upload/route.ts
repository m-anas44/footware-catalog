import { categoryPublicIdSchema } from "@/features/categories/schemas/category-schema";
import { requireAdminAuth } from "@/lib/auth/session";
import {
  AppError,
  BadRequestError,
  apiSuccess,
  handleApiError,
} from "@/lib/server/errors/app-error";
import { assertCsrfProtection } from "@/lib/server/middleware/csrf";
import {
  MAX_IMAGE_FILE_SIZE_BYTES,
  MAX_UPLOAD_FILES_PER_REQUEST,
  mediaService,
} from "@/server/services/media.service";

const MAX_MULTIPART_BODY_BYTES =
  MAX_IMAGE_FILE_SIZE_BYTES * MAX_UPLOAD_FILES_PER_REQUEST + 1024 * 1024;

export async function POST(request: Request) {
  try {
    assertCsrfProtection(request);
    await requireAdminAuth();

    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().includes("multipart/form-data")) {
      throw new AppError(
        "Content-Type must be multipart/form-data.",
        415,
        "UNSUPPORTED_MEDIA_TYPE"
      );
    }

    const contentLengthHeader = request.headers.get("content-length");
    if (contentLengthHeader) {
      const declaredLength = Number(contentLengthHeader);
      if (
        Number.isFinite(declaredLength) &&
        declaredLength > MAX_MULTIPART_BODY_BYTES
      ) {
        throw new AppError(
          "Upload payload exceeds the maximum allowed size.",
          413,
          "PAYLOAD_TOO_LARGE"
        );
      }
    }

    const formData = await request.formData();
    const rawEntries = [
      ...formData.getAll("files"),
      ...formData.getAll("file"),
    ];

    const files = rawEntries.filter(
      (entry): entry is File => entry instanceof File
    );

    if (files.length === 0) {
      throw new BadRequestError(
        "Please select at least one image file to upload.",
        "NO_FILES_PROVIDED"
      );
    }

    const rawCategoryPublicId = formData.get("categoryPublicId");
    const categoryPublicId =
      typeof rawCategoryPublicId === "string" && rawCategoryPublicId.trim()
        ? categoryPublicIdSchema.parse(rawCategoryPublicId.trim())
        : undefined;

    const uploadedImages = await mediaService.uploadFiles(
      files,
      categoryPublicId
    );

    return apiSuccess(
      request,
      { images: uploadedImages },
      "Product images uploaded successfully.",
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(request, error);
  }
}
