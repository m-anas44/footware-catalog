export type {
  Product,
  ProductCategorySummary,
  ProductColor,
  ProductImage,
  ProductStatus,
} from "@/types";

export interface ProductFormValues {
  name: string;
  slug: string;
  categoryPublicId: string;
  description: string;
  pairPrice: number;
  dozenDealEnabled: boolean;
  dozenDealPrice?: number;
  status: "draft" | "published";
  colors: { name: string; hex?: string }[];
  sizes: string[];
  images: {
    publicId: string;
    secureUrl: string;
    alt: string;
    isPrimary: boolean;
  }[];
}
