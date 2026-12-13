import { AppError, BadRequestError } from "@/lib/server/errors/app-error";

const DEFAULT_MAX_JSON_BYTES = 64 * 1024; // 64KB

export async function parseJsonBody(
  request: Request,
  maxBytes = DEFAULT_MAX_JSON_BYTES
): Promise<unknown> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new AppError(
      "Content-Type must be application/json.",
      415,
      "UNSUPPORTED_MEDIA_TYPE"
    );
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      throw new AppError(
        "Request payload exceeds the allowed size limit.",
        413,
        "PAYLOAD_TOO_LARGE"
      );
    }
  }

  const rawText = await request.text();
  if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
    throw new AppError(
      "Request payload exceeds the allowed size limit.",
      413,
      "PAYLOAD_TOO_LARGE"
    );
  }

  if (!rawText.trim()) {
    throw new BadRequestError("Request body cannot be empty.", "EMPTY_BODY");
  }

  return JSON.parse(rawText) as unknown;
}
