import { getProductBySlug } from '../data/menu';

export type ProductStatus = 'PUBLISHED' | 'DRAFT' | 'INACTIVE';
export type ProductCategory = 'coffee' | 'bakery' | 'tea' | 'seasonal';

export interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  sku: string;
  category: ProductCategory;
  description: string;
  status: ProductStatus;
  isActive: boolean;
  images: string[];
  originalPrice: number;
  discountPrice: number | null;
  discountPercent: number;
  stock: number;
  lowStockThreshold: number;
  isLowStock: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  viewCount: number;
  reviewCount: number;
  averageRating: number;
  reviewLikes: number;
  popularityScore: number;
  createdAt: string;
  updatedAt: string;
}

export interface DiscoveryProduct {
  id: string;
  name: string;
  slug: string;
  sku: string;
  category: string;
  description: string;
  images: string[];
  originalPrice: number;
  discountPrice: number | null;
  sellingPrice: number;
  discountPercent: number;
  stock: number;
  isFeatured: boolean;
  isActive: boolean;
  isNew: boolean;
  averageRating: number;
  reviewCount: number;
  reviewLikes: number;
  viewCount: number;
  popularityScore: number;
  createdAt: string;
  updatedAt: string;
}

export interface PopularityMetricInfo {
  key: string;
  label: string;
  weight: number;
}

export interface HomepageDiscoveryResponse {
  mostPopular: DiscoveryProduct[];
  featured: DiscoveryProduct[];
  newArrivals: DiscoveryProduct[];
  metricsUsed: PopularityMetricInfo[];
}

export type MenuSortOption =
  | 'newest'
  | 'oldest'
  | 'price_asc'
  | 'price_desc'
  | 'rating'
  | 'popular';

export interface MenuProductsResponse {
  products: DiscoveryProduct[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    hasMore: boolean;
  };
  filters: {
    categories: string[];
    priceBounds: {
      min: number;
      max: number;
    };
  };
}

export interface AdminProductsListResponse {
  products: AdminProduct[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
  counts: {
    all: number;
    published: number;
    draft: number;
    inactive: number;
    lowStock: number;
  };
}

export const CATEGORY_OPTIONS: Array<{ value: ProductCategory; label: string }> = [
  { value: 'coffee', label: 'Coffee' },
  { value: 'bakery', label: 'Bakery' },
  { value: 'tea', label: 'Tea' },
  { value: 'seasonal', label: 'Seasonal' },
];

export function getCategoryLabel(category: string): string {
  return CATEGORY_OPTIONS.find((c) => c.value === category)?.label ?? category;
}

export function getStatusMeta(status: ProductStatus): {
  label: string;
  badgeClass: string;
} {
  switch (status) {
    case 'PUBLISHED':
      return {
        label: 'Published',
        badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      };
    case 'DRAFT':
      return {
        label: 'Draft',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
      };
    case 'INACTIVE':
      return {
        label: 'Inactive',
        badgeClass: 'bg-stone-100 text-stone-600 border-stone-200',
      };
  }
}

export function getProductPrimaryImage(product: Pick<AdminProduct, 'images' | 'slug'>): string {
  if (product.images.length > 0 && product.images[0]) {
    return product.images[0];
  }
  return getProductBySlug(product.slug)?.image ?? '';
}

export function computeDiscountPercent(
  originalPrice: number,
  discountPrice: number | null | undefined,
): number {
  if (
    !Number.isFinite(originalPrice) ||
    originalPrice <= 0 ||
    discountPrice === null ||
    discountPrice === undefined ||
    !Number.isFinite(discountPrice) ||
    discountPrice <= 0 ||
    discountPrice >= originalPrice
  ) {
    return 0;
  }
  return Math.round(((originalPrice - discountPrice) / originalPrice) * 100);
}
