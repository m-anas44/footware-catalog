export interface ApiMetadata {
  timestamp: string;
  path: string;
  pagination?: PaginationMeta;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  metadata: ApiMetadata;
  code: string;
}

export interface AdminUserDTO {
  publicId: string;
  email: string;
  role: "admin";
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryDTO {
  publicId: string;
  name: string;
  slug: string;
  description?: string;
  isVisible: boolean;
  productCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductImageDTO {
  publicId: string;
  secureUrl: string;
  alt: string;
  isPrimary: boolean;
}

export interface ProductColorDTO {
  name: string;
  hex?: string;
}

export interface ProductCategorySummaryDTO {
  publicId: string;
  name: string;
  slug: string;
  isVisible: boolean;
}

export interface ProductDTO {
  publicId: string;
  name: string;
  slug: string;
  categoryPublicId: string;
  category?: ProductCategorySummaryDTO;
  description?: string;
  pairPrice: number;
  dozenDealEnabled: boolean;
  dozenDealPrice?: number;
  status: "draft" | "published";
  colors: ProductColorDTO[];
  sizes: string[];
  images: ProductImageDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedProductsDTO {
  items: ProductDTO[];
  pagination: PaginationMeta;
}

export interface AdminOverviewStatsDTO {
  totalProducts: number;
  publishedCount: number;
  draftCount: number;
  publiclyVisibleCount: number;
}

export interface AdminOverviewDTO {
  stats: AdminOverviewStatsDTO;
  recentProducts: ProductDTO[];
}
