import crypto from 'node:crypto';
import type { Product } from '@prisma/client';
import { prisma } from './prisma.ts';
import { calculateDiscountPercent } from './products.ts';

const DISCOVERY_CACHE_TTL_MS = 30_000; // 30 seconds
const VIEW_DEDUPE_WINDOW_MS = 30 * 60 * 1000; // 30 minutes
const NEW_ARRIVAL_WINDOW_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
const MAX_VIEW_DEDUPE_ENTRIES = 10_000;

export const AVAILABLE_POPULARITY_METRICS = [
  { key: 'reviews', label: 'Customer reviews', weight: 10 },
  { key: 'rating', label: 'Average rating', weight: 4 },
  { key: 'reviewLikes', label: 'Review likes', weight: 5 },
  { key: 'views', label: 'Unique product views', weight: 1 },
] as const;

export interface ProductEngagementMetrics {
  reviewCount: number;
  averageRating: number;
  reviewLikes: number;
  viewCount: number;
  popularityScore: number;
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

export interface HomepageDiscoveryResponse {
  mostPopular: DiscoveryProduct[];
  featured: DiscoveryProduct[];
  newArrivals: DiscoveryProduct[];
  metricsUsed: typeof AVAILABLE_POPULARITY_METRICS;
}

export type MenuSortOption =
  | 'newest'
  | 'oldest'
  | 'price_asc'
  | 'price_desc'
  | 'rating'
  | 'popular';

// In-memory cache + deduplication map (cleared cleanly on mutations)
let cachedPublicCatalog: { expiresAt: number; items: DiscoveryProduct[] } | null = null;
const viewDedupeMap = new Map<string, number>();

export function invalidateDiscoveryCache(): void {
  cachedPublicCatalog = null;
}

export function computePopularityScore(metrics: {
  viewCount: number;
  reviewCount: number;
  averageRating: number;
  reviewLikes: number;
}): number {
  const views = Math.max(0, metrics.viewCount);
  const reviews = Math.max(0, metrics.reviewCount);
  const likes = Math.max(0, metrics.reviewLikes);
  const ratingBonus = reviews > 0 ? Math.max(0, Math.min(5, metrics.averageRating)) * 4 : 0;
  const raw = reviews * 10 + ratingBonus + likes * 5 + views * 1;
  return Math.round(raw * 10) / 10;
}

export async function getEngagementBySlug(): Promise<
  Map<string, { reviewCount: number; averageRating: number; reviewLikes: number }>
> {
  const reviews = await prisma.review.findMany({
    select: {
      productSlug: true,
      rating: true,
      _count: {
        select: { likes: true },
      },
    },
  });

  const acc = new Map<
    string,
    { count: number; ratingSum: number; likesSum: number }
  >();

  for (const r of reviews) {
    const prev = acc.get(r.productSlug) ?? { count: 0, ratingSum: 0, likesSum: 0 };
    prev.count += 1;
    prev.ratingSum += r.rating;
    prev.likesSum += r._count.likes;
    acc.set(r.productSlug, prev);
  }

  const result = new Map<
    string,
    { reviewCount: number; averageRating: number; reviewLikes: number }
  >();

  for (const [slug, stats] of acc.entries()) {
    result.set(slug, {
      reviewCount: stats.count,
      averageRating:
        stats.count > 0 ? Math.round((stats.ratingSum / stats.count) * 10) / 10 : 0,
      reviewLikes: stats.likesSum,
    });
  }

  return result;
}

export function buildDiscoveryProduct(
  product: Product,
  engagement?: { reviewCount: number; averageRating: number; reviewLikes: number },
): DiscoveryProduct {
  const reviewCount = engagement?.reviewCount ?? 0;
  const averageRating = engagement?.averageRating ?? 0;
  const reviewLikes = engagement?.reviewLikes ?? 0;
  const viewCount = Math.max(0, product.viewCount ?? 0);
  const discountPercent = calculateDiscountPercent(
    product.originalPrice,
    product.discountPrice,
  );
  const sellingPrice =
    discountPercent > 0 && product.discountPrice !== null
      ? product.discountPrice
      : product.originalPrice;
  const isNew = Date.now() - product.createdAt.getTime() <= NEW_ARRIVAL_WINDOW_MS;

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    sku: product.sku,
    category: product.category,
    description: product.description,
    images: product.images,
    originalPrice: product.originalPrice,
    discountPrice: product.discountPrice,
    sellingPrice,
    discountPercent,
    stock: product.stock,
    isFeatured: product.isFeatured,
    isActive: product.isActive,
    isNew,
    averageRating,
    reviewCount,
    reviewLikes,
    viewCount,
    popularityScore: computePopularityScore({
      viewCount,
      reviewCount,
      averageRating,
      reviewLikes,
    }),
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

export async function getActiveInStockCatalog(): Promise<DiscoveryProduct[]> {
  if (cachedPublicCatalog && cachedPublicCatalog.expiresAt > Date.now()) {
    return cachedPublicCatalog.items;
  }

  const [products, engagementMap] = await Promise.all([
    prisma.product.findMany({
      where: {
        isActive: true,
        status: 'PUBLISHED',
        stock: { gt: 0 },
      },
      orderBy: { createdAt: 'desc' },
    }),
    getEngagementBySlug(),
  ]);

  const items = products.map((p) => buildDiscoveryProduct(p, engagementMap.get(p.slug)));
  cachedPublicCatalog = {
    expiresAt: Date.now() + DISCOVERY_CACHE_TTL_MS,
    items,
  };
  return items;
}

export async function getHomepageDiscovery(limit = 4): Promise<HomepageDiscoveryResponse> {
  const safeLimit = Math.max(1, Math.min(12, Math.trunc(limit)));
  const catalog = await getActiveInStockCatalog();

  // A. Most Popular — ranked strictly by real computed popularity score
  const mostPopular = [...catalog]
    .sort((a, b) => {
      if (b.popularityScore !== a.popularityScore) {
        return b.popularityScore - a.popularityScore;
      }
      if (b.reviewCount !== a.reviewCount) {
        return b.reviewCount - a.reviewCount;
      }
      return b.createdAt.localeCompare(a.createdAt);
    })
    .slice(0, safeLimit);

  // B. Featured Products — strictly admin-controlled isFeatured, sorted newest first
  const featured = catalog
    .filter((p) => p.isFeatured)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, safeLimit);

  // C. New Arrivals — strictly sorted by createdAt descending
  const newArrivals = [...catalog]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, safeLimit);

  return {
    mostPopular,
    featured,
    newArrivals,
    metricsUsed: AVAILABLE_POPULARITY_METRICS,
  };
}

export async function listPublicMenuProducts(options: {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  sort?: string;
  page?: number;
  pageSize?: number;
}) {
  const catalog = await getActiveInStockCatalog();

  const search = options.search?.trim().toLowerCase() ?? '';
  const category = options.category?.trim().toLowerCase() ?? 'all';
  const minPrice =
    typeof options.minPrice === 'number' && Number.isFinite(options.minPrice) && options.minPrice >= 0
      ? options.minPrice
      : undefined;
  const maxPrice =
    typeof options.maxPrice === 'number' && Number.isFinite(options.maxPrice) && options.maxPrice >= 0
      ? options.maxPrice
      : undefined;
  const minRating =
    typeof options.minRating === 'number' && Number.isFinite(options.minRating) && options.minRating > 0
      ? options.minRating
      : undefined;

  const sort: MenuSortOption =
    options.sort === 'oldest' ||
    options.sort === 'price_asc' ||
    options.sort === 'price_desc' ||
    options.sort === 'rating' ||
    options.sort === 'popular'
      ? options.sort
      : 'newest';

  const page = Math.max(1, Number.isFinite(options.page) ? Math.trunc(options.page!) : 1);
  const pageSize = Math.max(
    1,
    Math.min(36, Number.isFinite(options.pageSize) ? Math.trunc(options.pageSize!) : 9),
  );

  // Price bounds calculated across all active in-stock products
  const prices = catalog.map((p) => p.sellingPrice);
  const priceBounds = {
    min: prices.length > 0 ? Math.floor(Math.min(...prices)) : 0,
    max: prices.length > 0 ? Math.ceil(Math.max(...prices)) : 20,
  };

  const categories = Array.from(new Set(catalog.map((p) => p.category))).sort();

  const filtered = catalog.filter((p) => {
    if (category && category !== 'all' && p.category.toLowerCase() !== category) {
      return false;
    }
    if (search) {
      const matchName = p.name.toLowerCase().includes(search);
      const matchDesc = p.description.toLowerCase().includes(search);
      if (!matchName && !matchDesc) return false;
    }
    if (minPrice !== undefined && p.sellingPrice < minPrice) return false;
    if (maxPrice !== undefined && p.sellingPrice > maxPrice) return false;
    if (minRating !== undefined && p.averageRating < minRating) return false;
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (sort) {
      case 'oldest':
        return a.createdAt.localeCompare(b.createdAt);
      case 'price_asc':
        return a.sellingPrice - b.sellingPrice;
      case 'price_desc':
        return b.sellingPrice - a.sellingPrice;
      case 'rating':
        if (b.averageRating !== a.averageRating) {
          return b.averageRating - a.averageRating;
        }
        return b.reviewCount - a.reviewCount;
      case 'popular':
        if (b.popularityScore !== a.popularityScore) {
          return b.popularityScore - a.popularityScore;
        }
        return b.reviewCount - a.reviewCount;
      case 'newest':
      default:
        return b.createdAt.localeCompare(a.createdAt);
    }
  });

  const totalItems = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    products: sorted.slice(start, start + pageSize),
    pagination: {
      page: safePage,
      pageSize,
      totalItems,
      totalPages,
      hasMore: safePage < totalPages,
    },
    filters: {
      categories,
      priceBounds,
    },
  };
}

function pruneViewDedupeMap(now: number): void {
  if (viewDedupeMap.size < MAX_VIEW_DEDUPE_ENTRIES) return;
  for (const [key, expiresAt] of viewDedupeMap.entries()) {
    if (expiresAt <= now) viewDedupeMap.delete(key);
  }
  if (viewDedupeMap.size >= MAX_VIEW_DEDUPE_ENTRIES) {
    viewDedupeMap.clear();
  }
}

export function hashViewerKey(raw: string): string {
  return crypto.createHash('sha256').update(raw, 'utf8').digest('hex').slice(0, 24);
}

/**
 * Increments a product's viewCount at most once per viewer per 30-minute window
 * so repeated page refreshes cannot artificially inflate popularity.
 */
export async function recordUniqueProductView(
  slug: string,
  viewerIdentifier: string,
): Promise<{ counted: boolean; viewCount?: number }> {
  const now = Date.now();
  pruneViewDedupeMap(now);

  const key = `${hashViewerKey(viewerIdentifier)}:${slug}`;
  const expiresAt = viewDedupeMap.get(key);
  if (expiresAt && expiresAt > now) {
    return { counted: false };
  }

  const product = await prisma.product.findUnique({
    where: { slug },
    select: { id: true, isActive: true, status: true },
  });

  if (!product || !product.isActive || product.status !== 'PUBLISHED') {
    return { counted: false };
  }

  viewDedupeMap.set(key, now + VIEW_DEDUPE_WINDOW_MS);

  const updated = await prisma.product.update({
    where: { id: product.id },
    data: { viewCount: { increment: 1 } },
    select: { viewCount: true },
  });

  invalidateDiscoveryCache();
  return { counted: true, viewCount: updated.viewCount };
}
