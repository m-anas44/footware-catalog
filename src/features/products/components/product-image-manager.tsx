"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import { Loader2, Star, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ProductImage } from "@/types";
import { cn } from "@/lib/utils";

const ALLOWED_CLIENT_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const MAX_CLIENT_FILE_SIZE_BYTES = 5 * 1024 * 1024;

export type ManagedProductImage =
  | {
      kind: "uploaded";
      key: string;
      publicId: string;
      secureUrl: string;
      alt: string;
      isPrimary: boolean;
    }
  | {
      kind: "local";
      key: string;
      file: File;
      previewUrl: string;
      alt: string;
      isPrimary: boolean;
    };

export function toManagedProductImages(
  images: ProductImage[]
): ManagedProductImage[] {
  return images.map((img) => ({
    kind: "uploaded",
    key: img.publicId,
    publicId: img.publicId,
    secureUrl: img.secureUrl,
    alt: img.alt,
    isPrimary: img.isPrimary,
  }));
}

interface ProductImageManagerProps {
  images: ManagedProductImage[];
  productName: string;
  onChange: (images: ManagedProductImage[]) => void;
  disabled?: boolean;
  isUploading?: boolean;
  error?: string;
}

export function ProductImageManager({
  images,
  productName,
  onChange,
  disabled = false,
  isUploading = false,
  error,
}: ProductImageManagerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const latestImagesRef = useRef<ManagedProductImage[]>(images);

  useEffect(() => {
    latestImagesRef.current = images;
  }, [images]);

  useEffect(() => {
    return () => {
      for (const img of latestImagesRef.current) {
        if (img.kind === "local" && img.previewUrl.startsWith("blob:")) {
          URL.revokeObjectURL(img.previewUrl);
        }
      }
    };
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const validFiles: File[] = [];
    for (const file of files) {
      if (!ALLOWED_CLIENT_MIME_TYPES.has(file.type)) {
        toast.error(
          `"${file.name}" has an unsupported format. Use JPEG, PNG, WebP, or AVIF.`
        );
        continue;
      }
      if (file.size > MAX_CLIENT_FILE_SIZE_BYTES) {
        toast.error(`"${file.name}" exceeds the 5MB upload limit.`);
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length === 0) {
      e.target.value = "";
      return;
    }

    if (images.length + validFiles.length > 15) {
      toast.error("Maximum 15 images allowed per product.");
      e.target.value = "";
      return;
    }

    const newItems: ManagedProductImage[] = validFiles.map((file, index) => {
      const previewUrl = URL.createObjectURL(file);
      const baseAlt = productName.trim() || file.name.replace(/\.[^.]+$/, "");
      return {
        kind: "local",
        key: `local-${crypto.randomUUID()}`,
        file,
        previewUrl,
        alt: `${baseAlt} view ${images.length + index + 1}`,
        isPrimary: images.length === 0 && index === 0,
      };
    });

    onChange([...images, ...newItems]);
    e.target.value = "";
  };

  const handleSetPrimary = (key: string) => {
    onChange(
      images.map((img) => ({
        ...img,
        isPrimary: img.key === key,
      }))
    );
  };

  const handleUpdateAlt = (key: string, alt: string) => {
    onChange(images.map((img) => (img.key === key ? { ...img, alt } : img)));
  };

  const handleRemove = (key: string) => {
    const target = images.find((img) => img.key === key);
    if (target?.kind === "local" && target.previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(target.previewUrl);
    }
    const remaining = images.filter((img) => img.key !== key);
    if (remaining.length > 0 && !remaining.some((img) => img.isPrimary)) {
      remaining[0] = { ...remaining[0], isPrimary: true };
    }
    onChange(remaining);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-dashed border-border bg-muted/20 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="text-sm font-medium text-foreground">
            Upload product images
          </p>
          <p className="text-xs text-muted-foreground">
            JPEG, PNG, WebP, or AVIF up to 5MB each. Images upload securely to
            Cloudinary when you save.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            multiple
            disabled={disabled || isUploading}
            onChange={handleFileSelect}
            className="hidden"
          />
          <Button
            type="button"
            variant="default"
            size="sm"
            disabled={disabled || isUploading}
            onClick={() => fileInputRef.current?.click()}
          >
            {isUploading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="size-4" />
                Select Images
              </>
            )}
          </Button>
        </div>
      </div>

      {error && (
        <p className="text-xs font-medium text-destructive" role="alert">
          {error}
        </p>
      )}

      {images.length === 0 ? (
        <div className="rounded-lg border border-border bg-background px-4 py-8 text-center text-xs text-muted-foreground">
          No images selected yet. Select one or more images above.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((img) => {
            const previewSrc =
              img.kind === "uploaded" ? img.secureUrl : img.previewUrl;
            return (
              <div
                key={img.key}
                className={cn(
                  "overflow-hidden rounded-xl border bg-card transition-all",
                  img.isPrimary
                    ? "border-primary ring-2 ring-primary/15"
                    : "border-border"
                )}
              >
                <div className="relative aspect-[4/3] w-full bg-[#F5F4F1]">
                  <Image
                    src={previewSrc}
                    alt={img.alt || "Product preview"}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                  {img.isPrimary && (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-medium text-primary-foreground">
                      <Star className="size-3 fill-current" />
                      Primary
                    </span>
                  )}
                  {img.kind === "local" && (
                    <span className="absolute top-2 right-2 rounded-full bg-background/85 px-2 py-0.5 text-[10px] font-medium text-foreground backdrop-blur-xs">
                      Pending upload
                    </span>
                  )}
                </div>

                <div className="space-y-2.5 p-3">
                  <Input
                    value={img.alt}
                    disabled={disabled || isUploading}
                    onChange={(e) => handleUpdateAlt(img.key, e.target.value)}
                    placeholder="Image alt text"
                    aria-label="Image alt text"
                    className="h-8 text-xs"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <Button
                      type="button"
                      variant={img.isPrimary ? "secondary" : "outline"}
                      size="xs"
                      disabled={disabled || isUploading || img.isPrimary}
                      onClick={() => handleSetPrimary(img.key)}
                    >
                      <Star className="size-3" />
                      {img.isPrimary ? "Primary Image" : "Set Primary"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      disabled={disabled || isUploading}
                      onClick={() => handleRemove(img.key)}
                      aria-label="Remove image"
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
