"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calculator, Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useAdminCatalog } from "@/features/admin/components/admin-catalog-provider";
import { productApi } from "@/features/products/api/product-api";
import {
  ProductImageManager,
  toManagedProductImages,
  type ManagedProductImage,
} from "@/features/products/components/product-image-manager";
import { productSchema } from "@/features/products/schemas/product-schema";
import { ApiClientError } from "@/lib/api/axios";
import {
  SIMPLE_COLOR_PRESETS,
  formatCurrency,
  resolveColorHex,
} from "@/lib/colors";
import type { Product, ProductColor, ProductImage, ProductStatus } from "@/types";
import { cn, slugify } from "@/lib/utils";

const COMMON_EU_SIZES = ["37", "38", "39", "40", "41", "42", "43", "44", "45", "46"];

interface ProductFormProps {
  initialProduct?: Product;
}

type FormErrors = Partial<
  Record<
    | "name"
    | "slug"
    | "categoryPublicId"
    | "description"
    | "pairPrice"
    | "dozenDealPrice"
    | "colors"
    | "sizes"
    | "images",
    string
  >
>;

export function ProductForm({ initialProduct }: ProductFormProps) {
  const router = useRouter();
  const { categories, createProduct, updateProduct } = useAdminCatalog();
  const isEditing = Boolean(initialProduct);

  const [name, setName] = useState(initialProduct?.name ?? "");
  const [slug, setSlug] = useState(initialProduct?.slug ?? "");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(
    Boolean(initialProduct)
  );
  const [selectedCategoryPublicId, setSelectedCategoryPublicId] = useState(
    initialProduct?.categoryPublicId ?? ""
  );
  const categoryPublicId =
    selectedCategoryPublicId || categories[0]?.publicId || "";
  const [description, setDescription] = useState(
    initialProduct?.description ?? ""
  );
  const [pairPriceInput, setPairPriceInput] = useState(
    initialProduct?.pairPrice ? String(initialProduct.pairPrice) : ""
  );
  const [dozenDealEnabled, setDozenDealEnabled] = useState(
    Boolean(initialProduct?.dozenDealEnabled)
  );
  const [dozenDealPriceInput, setDozenDealPriceInput] = useState(
    initialProduct?.dozenDealPrice !== undefined
      ? String(initialProduct.dozenDealPrice)
      : ""
  );
  const [status, setStatus] = useState<ProductStatus>(
    initialProduct?.status ?? "draft"
  );
  const [colors, setColors] = useState<ProductColor[]>(
    initialProduct?.colors ?? []
  );
  const [sizes, setSizes] = useState<string[]>(initialProduct?.sizes ?? []);
  const [images, setImages] = useState<ManagedProductImage[]>(() =>
    initialProduct ? toManagedProductImages(initialProduct.images) : []
  );

  const [newColorName, setNewColorName] = useState("");
  const [customSize, setCustomSize] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedCategory = categories.find(
    (c) => c.publicId === categoryPublicId
  );

  const parsedPairPrice = Number(pairPriceInput);
  const calculatedDozenPrice =
    Number.isFinite(parsedPairPrice) && parsedPairPrice > 0
      ? parsedPairPrice * 12
      : 0;

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugManuallyEdited) {
      setSlug(slugify(value));
    }
    if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
  };

  const handleToggleDozenDeal = (checked: boolean) => {
    setDozenDealEnabled(checked);
    if (checked && !dozenDealPriceInput.trim() && calculatedDozenPrice > 0) {
      setDozenDealPriceInput(String(calculatedDozenPrice));
    }
    if (!checked && errors.dozenDealPrice) {
      setErrors((prev) => ({ ...prev, dozenDealPrice: undefined }));
    }
  };

  const handleAutoCalculateDozenPrice = () => {
    if (calculatedDozenPrice <= 0) {
      toast.error("Enter a valid pair price first.");
      return;
    }
    setDozenDealPriceInput(String(calculatedDozenPrice));
    if (errors.dozenDealPrice) {
      setErrors((prev) => ({ ...prev, dozenDealPrice: undefined }));
    }
  };

  const handleAddColor = (colorNameOverride?: string) => {
    const trimmed = (colorNameOverride ?? newColorName).trim();
    if (!trimmed) {
      toast.error("Enter a color name before adding.");
      return;
    }
    if (colors.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      toast.error(`Color "${trimmed}" is already added.`);
      return;
    }
    setColors((prev) => [
      ...prev,
      { name: trimmed, hex: resolveColorHex(trimmed) },
    ]);
    if (!colorNameOverride) {
      setNewColorName("");
    }
    if (errors.colors) setErrors((prev) => ({ ...prev, colors: undefined }));
  };

  const handleRemoveColor = (colorName: string) => {
    setColors((prev) => prev.filter((c) => c.name !== colorName));
  };

  const handleToggleSize = (size: string) => {
    setSizes((prev) =>
      prev.includes(size)
        ? prev.filter((s) => s !== size)
        : [...prev, size].sort((a, b) =>
            a.localeCompare(b, undefined, { numeric: true })
          )
    );
    if (errors.sizes) setErrors((prev) => ({ ...prev, sizes: undefined }));
  };

  const handleAddCustomSize = () => {
    const trimmed = customSize.trim();
    if (!trimmed) return;
    if (!sizes.includes(trimmed)) {
      setSizes((prev) =>
        [...prev, trimmed].sort((a, b) =>
          a.localeCompare(b, undefined, { numeric: true })
        )
      );
      if (errors.sizes) setErrors((prev) => ({ ...prev, sizes: undefined }));
    }
    setCustomSize("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (images.length === 0) {
      setErrors((prev) => ({
        ...prev,
        images: "Upload at least one product image.",
      }));
      toast.error("Upload at least one product image.");
      return;
    }

    if (images.filter((img) => img.isPrimary).length !== 1) {
      setErrors((prev) => ({
        ...prev,
        images: "Exactly one image must be selected as the primary image.",
      }));
      toast.error("Select one image as the primary image.");
      return;
    }

    if (images.some((img) => !img.alt.trim())) {
      setErrors((prev) => ({
        ...prev,
        images: "Every product image requires alt text.",
      }));
      toast.error("Enter alt text for every image.");
      return;
    }

    const resolvedDozenDealPrice = dozenDealEnabled
      ? dozenDealPriceInput.trim()
        ? Number(dozenDealPriceInput)
        : calculatedDozenPrice > 0
          ? calculatedDozenPrice
          : undefined
      : undefined;

    const placeholderImages: ProductImage[] = images.map((img, idx) => ({
      publicId:
        img.kind === "uploaded"
          ? img.publicId
          : `factory-catalog/products/pending_${idx}`,
      secureUrl:
        img.kind === "uploaded"
          ? img.secureUrl
          : "https://res.cloudinary.com/placeholder/image/upload/pending.jpg",
      alt: img.alt.trim(),
      isPrimary: img.isPrimary,
    }));

    const preCheck = productSchema.safeParse({
      name,
      slug,
      categoryPublicId,
      description,
      pairPrice: pairPriceInput.trim() ? Number(pairPriceInput) : 0,
      dozenDealEnabled,
      dozenDealPrice: resolvedDozenDealPrice,
      status,
      colors,
      sizes,
      images: placeholderImages,
    });

    if (!preCheck.success) {
      const nextErrors: FormErrors = {};
      for (const issue of preCheck.error.issues) {
        const key = issue.path[0] as keyof FormErrors | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);
      toast.error("Please fix the highlighted validation errors.");
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      let resolvedImages = images;
      const localItems = images.filter(
        (img): img is Extract<ManagedProductImage, { kind: "local" }> =>
          img.kind === "local"
      );

      if (localItems.length > 0) {
        setIsUploadingImages(true);
        const uploadedAssets = await productApi.uploadImages(
          localItems.map((item) => item.file),
          categoryPublicId
        );
        setIsUploadingImages(false);

        let uploadIdx = 0;
        resolvedImages = images.map((item) => {
          if (item.kind === "uploaded") {
            return item;
          }
          const asset = uploadedAssets[uploadIdx++];
          if (item.previewUrl.startsWith("blob:")) {
            URL.revokeObjectURL(item.previewUrl);
          }
          return {
            kind: "uploaded" as const,
            key: asset.publicId,
            publicId: asset.publicId,
            secureUrl: asset.secureUrl,
            alt: item.alt.trim(),
            isPrimary: item.isPrimary,
          };
        });

        setImages(resolvedImages);
      }

      const finalImages: ProductImage[] = resolvedImages.map((img) => {
        if (img.kind !== "uploaded") {
          throw new Error("Image upload state was incomplete.");
        }
        return {
          publicId: img.publicId,
          secureUrl: img.secureUrl,
          alt: img.alt.trim(),
          isPrimary: img.isPrimary,
        };
      });

      const payload = {
        name: preCheck.data.name,
        slug: preCheck.data.slug,
        categoryPublicId: preCheck.data.categoryPublicId,
        description: preCheck.data.description ?? "",
        pairPrice: preCheck.data.pairPrice,
        dozenDealEnabled: preCheck.data.dozenDealEnabled,
        ...(preCheck.data.dozenDealEnabled &&
        preCheck.data.dozenDealPrice !== undefined
          ? { dozenDealPrice: preCheck.data.dozenDealPrice }
          : {}),
        status: preCheck.data.status,
        colors: preCheck.data.colors,
        sizes: preCheck.data.sizes,
        images: finalImages,
      };

      if (isEditing && initialProduct) {
        await updateProduct(initialProduct.publicId, payload);
        toast.success(`Updated "${payload.name}".`);
      } else {
        await createProduct(payload);
        toast.success(`Created "${payload.name}".`);
      }

      router.push("/admin/products");
    } catch (error) {
      setIsUploadingImages(false);
      if (error instanceof ApiClientError) {
        if (error.fieldErrors) {
          setErrors({
            name: error.fieldErrors.name,
            slug: error.fieldErrors.slug,
            categoryPublicId: error.fieldErrors.categoryPublicId,
            description: error.fieldErrors.description,
            pairPrice: error.fieldErrors.pairPrice,
            dozenDealPrice: error.fieldErrors.dozenDealPrice,
            colors: error.fieldErrors.colors,
            sizes: error.fieldErrors.sizes,
            images: error.fieldErrors.images,
          });
        }
        toast.error(error.message);
      } else {
        toast.error("Failed to save product. Please try again.");
      }
    } finally {
      setIsUploadingImages(false);
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Main Column */}
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="product-name">Product Name *</Label>
                  <Input
                    id="product-name"
                    value={name}
                    disabled={isSubmitting}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g. Classic Leather Loafer"
                    aria-invalid={Boolean(errors.name)}
                  />
                  {errors.name && (
                    <p className="text-xs text-destructive">{errors.name}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="product-slug">URL Slug *</Label>
                  <Input
                    id="product-slug"
                    value={slug}
                    disabled={isSubmitting}
                    onChange={(e) => {
                      setSlugManuallyEdited(true);
                      setSlug(slugify(e.target.value));
                      if (errors.slug) {
                        setErrors((prev) => ({ ...prev, slug: undefined }));
                      }
                    }}
                    placeholder="classic-leather-loafer"
                    aria-invalid={Boolean(errors.slug)}
                  />
                  {errors.slug && (
                    <p className="text-xs text-destructive">{errors.slug}</p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="product-description">
                  Description{" "}
                  <span className="font-normal text-muted-foreground">
                    (optional)
                  </span>
                </Label>
                <Textarea
                  id="product-description"
                  value={description}
                  disabled={isSubmitting}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Materials, sole construction, comfort notes..."
                  rows={4}
                />
                {errors.description && (
                  <p className="text-xs text-destructive">
                    {errors.description}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Pricing Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Pricing</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="pair-price">Price per Pair (Rs.) *</Label>
                <Input
                  id="pair-price"
                  type="number"
                  min={1}
                  step="any"
                  value={pairPriceInput}
                  disabled={isSubmitting}
                  onChange={(e) => {
                    setPairPriceInput(e.target.value);
                    if (errors.pairPrice) {
                      setErrors((prev) => ({ ...prev, pairPrice: undefined }));
                    }
                  }}
                  placeholder="e.g. 1500"
                  className="max-w-xs"
                  aria-invalid={Boolean(errors.pairPrice)}
                />
                {errors.pairPrice && (
                  <p className="text-xs text-destructive">{errors.pairPrice}</p>
                )}
              </div>

              <div className="space-y-4 rounded-lg border border-border bg-muted/20 p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <Label htmlFor="dozen-deal-switch" className="text-sm">
                      12 Pairs Deal (Optional)
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Offer a 12-pair bundle price — auto-calculated from the
                      pair price or entered manually.
                    </p>
                  </div>
                  <Switch
                    id="dozen-deal-switch"
                    checked={dozenDealEnabled}
                    disabled={isSubmitting}
                    onCheckedChange={handleToggleDozenDeal}
                  />
                </div>

                {dozenDealEnabled && (
                  <div className="space-y-2 border-t border-border pt-3">
                    <Label htmlFor="dozen-deal-price">
                      12 Pairs Deal Price (Rs.)
                    </Label>
                    <div className="flex flex-wrap items-center gap-2">
                      <Input
                        id="dozen-deal-price"
                        type="number"
                        min={1}
                        step="any"
                        value={dozenDealPriceInput}
                        disabled={isSubmitting}
                        onChange={(e) => {
                          setDozenDealPriceInput(e.target.value);
                          if (errors.dozenDealPrice) {
                            setErrors((prev) => ({
                              ...prev,
                              dozenDealPrice: undefined,
                            }));
                          }
                        }}
                        placeholder={
                          calculatedDozenPrice > 0
                            ? String(calculatedDozenPrice)
                            : "e.g. 16800"
                        }
                        className="max-w-xs"
                        aria-invalid={Boolean(errors.dozenDealPrice)}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isSubmitting || calculatedDozenPrice <= 0}
                        onClick={handleAutoCalculateDozenPrice}
                      >
                        <Calculator className="size-3.5" />
                        Auto-calculate (12 × pair)
                      </Button>
                    </div>
                    {calculatedDozenPrice > 0 && (
                      <p className="text-xs text-muted-foreground">
                        Standard 12 × pair price:{" "}
                        {formatCurrency(calculatedDozenPrice)}
                      </p>
                    )}
                    {errors.dozenDealPrice && (
                      <p className="text-xs text-destructive">
                        {errors.dozenDealPrice}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Product Imagery *</CardTitle>
            </CardHeader>
            <CardContent>
              <ProductImageManager
                images={images}
                productName={name}
                disabled={isSubmitting}
                isUploading={isUploadingImages}
                onChange={(next) => {
                  setImages(next);
                  if (errors.images) {
                    setErrors((prev) => ({ ...prev, images: undefined }));
                  }
                }}
                error={errors.images}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Colors & Sizes *</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Simple Colors */}
              <div className="space-y-3">
                <Label htmlFor="color-input">Product Colors *</Label>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    id="color-input"
                    value={newColorName}
                    disabled={isSubmitting}
                    onChange={(e) => setNewColorName(e.target.value)}
                    placeholder="Type a simple color (e.g. Black, Brown, Peach)"
                    className="max-w-xs"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddColor();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isSubmitting}
                    onClick={() => handleAddColor()}
                  >
                    <Plus className="size-4" />
                    Add Color
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">Quick add:</span>
                  {SIMPLE_COLOR_PRESETS.map((colorName) => (
                    <button
                      key={colorName}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleAddColor(colorName)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-0.5 text-xs text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                    >
                      <span
                        className="size-2.5 rounded-full border border-border"
                        style={{ backgroundColor: resolveColorHex(colorName) }}
                      />
                      {colorName}
                    </button>
                  ))}
                </div>

                {colors.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {colors.map((color) => (
                      <span
                        key={color.name}
                        className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/40 py-1 pr-1.5 pl-2.5 text-xs font-medium"
                      >
                        <span
                          className="size-3 rounded-full border border-border/80"
                          style={{
                            backgroundColor: resolveColorHex(
                              color.name,
                              color.hex
                            ),
                          }}
                        />
                        {color.name}
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleRemoveColor(color.name)}
                          aria-label={`Remove ${color.name}`}
                          className="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          <X className="size-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {errors.colors && (
                  <p className="text-xs text-destructive">{errors.colors}</p>
                )}
              </div>

              {/* Sizes */}
              <div className="space-y-3 border-t border-border pt-5">
                <Label>Available Sizes (EU) *</Label>
                <div className="flex flex-wrap gap-2">
                  {COMMON_EU_SIZES.map((size) => {
                    const active = sizes.includes(size);
                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => handleToggleSize(size)}
                        className={cn(
                          "flex h-9 min-w-11 items-center justify-center rounded-lg border px-3 text-xs font-medium transition-colors",
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-foreground hover:border-foreground/40"
                        )}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <Input
                    value={customSize}
                    disabled={isSubmitting}
                    onChange={(e) => setCustomSize(e.target.value)}
                    placeholder="Custom size (e.g. 47 or 7/10)"
                    className="max-w-xs"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddCustomSize();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isSubmitting}
                    onClick={handleAddCustomSize}
                  >
                    Add
                  </Button>
                </div>

                {sizes.some((s) => !COMMON_EU_SIZES.includes(s)) && (
                  <div className="flex flex-wrap gap-1.5">
                    {sizes
                      .filter((s) => !COMMON_EU_SIZES.includes(s))
                      .map((size) => (
                        <span
                          key={size}
                          className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/40 px-2 py-0.5 text-xs"
                        >
                          {size}
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => handleToggleSize(size)}
                            aria-label={`Remove size ${size}`}
                          >
                            <X className="size-3" />
                          </button>
                        </span>
                      ))}
                  </div>
                )}

                {errors.sizes && (
                  <p className="text-xs text-destructive">{errors.sizes}</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Sidebar Column */}
        <div className="space-y-6 lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Organization</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Category *</Label>
                {categories.length === 0 ? (
                  <p className="text-xs text-amber-600 dark:text-amber-400">
                    Create a category first before creating a product.
                  </p>
                ) : (
                  <Select
                    value={categoryPublicId}
                    disabled={isSubmitting}
                    onValueChange={(val) => {
                      if (val) {
                        setSelectedCategoryPublicId(val);
                        if (errors.categoryPublicId) {
                          setErrors((prev) => ({
                            ...prev,
                            categoryPublicId: undefined,
                          }));
                        }
                      }
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select category">
                        {selectedCategory
                          ? `${selectedCategory.name}${!selectedCategory.isVisible ? " (Hidden)" : ""}`
                          : "Select category"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.publicId} value={cat.publicId}>
                          {cat.name} {!cat.isVisible ? "(Hidden)" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {selectedCategory && !selectedCategory.isVisible && (
                  <p className="text-xs text-amber-600 dark:text-amber-400">
                    This category is currently hidden. Products inside it will
                    not appear in the public catalog.
                  </p>
                )}
                {errors.categoryPublicId && (
                  <p className="text-xs text-destructive">
                    {errors.categoryPublicId}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Publication Status *</Label>
                <Select
                  value={status}
                  disabled={isSubmitting}
                  onValueChange={(val) => {
                    if (val === "draft" || val === "published") {
                      setStatus(val);
                    }
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {status === "published" ? "Published" : "Draft"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="published">Published</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Only published products in visible categories appear on the
                  public storefront.
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">
            <Button
              type="submit"
              disabled={isSubmitting || categories.length === 0}
              className="w-full"
              size="lg"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  {isUploadingImages
                    ? "Uploading images..."
                    : isEditing
                      ? "Saving..."
                      : "Creating..."}
                </>
              ) : isEditing ? (
                "Save Changes"
              ) : (
                "Create Product"
              )}
            </Button>
            <Link
              href="/admin/products"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "w-full"
              )}
            >
              Cancel
            </Link>
          </div>
        </div>
      </div>
    </form>
  );
}
