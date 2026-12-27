import { Prisma, type Product } from '@prisma/client';
import { z } from 'zod';
import { computePopularityScore, getEngagementBySlug } from './discovery.ts';
import { prisma } from './prisma.ts';

export const PRODUCT_CATEGORIES = ['coffee', 'bakery', 'tea', 'seasonal'] as const;
export const PRODUCT_STATUSES = ['PUBLISHED', 'DRAFT', 'INACTIVE'] as const;

export const OBJECT_ID_REGEX = /^[a-f0-9]{24}$/i;

function isSafeImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const productInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Product name must be at least 2 characters.')
      .max(120, 'Product name must be 120 characters or fewer.'),
    category: z.enum(PRODUCT_CATEGORIES, {
      message: 'Please choose a valid category.',
    }),
    description: z
      .string()
      .trim()
      .min(10, 'Description must be at least 10 characters.')
      .max(2000, 'Description must be 2,000 characters or fewer.'),
    sku: z
      .string()
      .trim()
      .toUpperCase()
      .min(2, 'SKU must be at least 2 characters.')
      .max(40, 'SKU must be 40 characters or fewer.')
      .regex(
        /^[A-Z0-9][A-Z0-9-_]*$/,
        'SKU may only contain letters, numbers, hyphens, and underscores.',
      ),
    status: z.enum(PRODUCT_STATUSES).default('DRAFT'),
    isActive: z.boolean().optional(),
    images: z
      .array(
        z.string().trim().refine(isSafeImageUrl, {
          message: 'Each image must be a valid http(s) URL or relative path.',
        }),
      )
      .max(4, 'You can add up to 4 product images.')
      .default([]),
    originalPrice: z.coerce
      .number()
      .finite('Original price must be a valid number.')
      .positive('Original price must be greater than 0.')
      .max(10000, 'Original price looks too high.'),
    discountPrice: z
      .union([z.null(), z.literal(''), z.coerce.number().finite()])
      .optional()
      .transform((val) => {
        if (val === null || val === undefined || val === '') return null;
        return Number(val);
      }),
    stock: z.coerce
      .number()
      .int('Stock quantity must be a whole number.')
      .min(0, 'Stock quantity cannot be negative.')
      .max(100000, 'Stock quantity looks too high.'),
    lowStockThreshold: z.coerce
      .number()
      .int('Low-stock threshold must be a whole number.')
      .min(0, 'Low-stock threshold cannot be negative.')
      .max(10000, 'Low-stock threshold looks too high.')
      .default(5),
    isFeatured: z.boolean().default(false),
    isBestSeller: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.discountPrice !== null) {
      if (data.discountPrice <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['discountPrice'],
          message: 'Discount price must be greater than 0.',
        });
      } else if (data.discountPrice >= data.originalPrice) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['discountPrice'],
          message: 'Discount price must be lower than original price.',
        });
      }
    }
  });

export const bulkIdsSchema = z.object({
  ids: z
    .array(z.string().regex(OBJECT_ID_REGEX, 'Invalid product ID.'))
    .min(1, 'Select at least one product.')
    .max(100, 'You can update up to 100 products at once.'),
});

export const bulkStatusSchema = bulkIdsSchema.extend({
  status: z.enum(PRODUCT_STATUSES),
});

export const productFlagsSchema = z
  .object({
    isFeatured: z.boolean().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((d) => d.isFeatured !== undefined || d.isActive !== undefined, {
    message: 'Provide isFeatured or isActive to update.',
  });

export const uploadImageSchema = z.object({
  dataUrl: z.string().min(32, 'Invalid image payload.'),
  filename: z.string().max(180).optional(),
});

export function slugifyProductName(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'product';
}

export async function generateUniqueSlug(
  name: string,
  excludeId?: string,
): Promise<string> {
  const base = slugifyProductName(name);
  let candidate = base;
  let counter = 2;

  for (;;) {
    const existing = await prisma.product.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing || (excludeId && existing.id === excludeId)) {
      return candidate;
    }
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

export function calculateDiscountPercent(
  originalPrice: number,
  discountPrice: number | null,
): number {
  if (discountPrice === null || discountPrice <= 0 || discountPrice >= originalPrice) {
    return 0;
  }
  return Math.round(((originalPrice - discountPrice) / originalPrice) * 100);
}

export function serializeProduct(
  product: Product,
  engagement?: { reviewCount: number; averageRating: number; reviewLikes: number },
) {
  const reviewCount = engagement?.reviewCount ?? 0;
  const averageRating = engagement?.averageRating ?? 0;
  const reviewLikes = engagement?.reviewLikes ?? 0;
  const viewCount = Math.max(0, product.viewCount ?? 0);

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    sku: product.sku,
    category: product.category,
    description: product.description,
    status: product.status,
    isActive: product.isActive,
    images: product.images,
    originalPrice: product.originalPrice,
    discountPrice: product.discountPrice,
    discountPercent: calculateDiscountPercent(
      product.originalPrice,
      product.discountPrice,
    ),
    stock: product.stock,
    lowStockThreshold: product.lowStockThreshold,
    isLowStock: product.stock <= product.lowStockThreshold,
    isFeatured: product.isFeatured,
    isBestSeller: product.isBestSeller,
    viewCount,
    reviewCount,
    averageRating,
    reviewLikes,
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

export async function listAdminProducts(options: {
  search?: string;
  category?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}) {
  const search = options.search?.trim().toLowerCase() ?? '';
  const category = options.category?.trim().toLowerCase() ?? 'all';
  const status = options.status?.trim().toUpperCase() ?? 'ALL';
  const page = Math.max(1, Number.isFinite(options.page) ? Math.trunc(options.page!) : 1);
  const pageSize = Math.max(
    1,
    Math.min(50, Number.isFinite(options.pageSize) ? Math.trunc(options.pageSize!) : 8),
  );

  // Fetch full catalog + engagement metrics once for accurate counts & popularity scores
  const [allProducts, engagementMap] = await Promise.all([
    prisma.product.findMany({
      orderBy: { createdAt: 'desc' },
    }),
    getEngagementBySlug(),
  ]);

  const counts = {
    all: allProducts.length,
    published: 0,
    draft: 0,
    inactive: 0,
    lowStock: 0,
  };

  for (const p of allProducts) {
    if (p.status === 'PUBLISHED' && p.isActive) counts.published += 1;
    else if (p.status === 'DRAFT' && p.isActive) counts.draft += 1;
    if (!p.isActive || p.status === 'INACTIVE') counts.inactive += 1;
    if (p.stock <= p.lowStockThreshold) counts.lowStock += 1;
  }

  const filtered = allProducts.filter((p) => {
    if (category && category !== 'all' && p.category.toLowerCase() !== category) {
      return false;
    }
    if (status === 'LOW_STOCK') {
      if (p.stock > p.lowStockThreshold) return false;
    } else if (status === 'INACTIVE') {
      if (p.isActive && p.status !== 'INACTIVE') return false;
    } else if (status === 'PUBLISHED') {
      if (!p.isActive || p.status !== 'PUBLISHED') return false;
    } else if (status === 'DRAFT') {
      if (!p.isActive || p.status !== 'DRAFT') return false;
    }
    if (search) {
      const hayName = p.name.toLowerCase();
      const haySku = p.sku.toLowerCase();
      if (!hayName.includes(search) && !haySku.includes(search)) {
        return false;
      }
    }
    return true;
  });

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const paged = filtered.slice(start, start + pageSize);

  return {
    products: paged.map((p) => serializeProduct(p, engagementMap.get(p.slug))),
    pagination: {
      page: safePage,
      pageSize,
      totalItems,
      totalPages,
    },
    counts,
  };
}

export function isPrismaUniqueConstraintError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}
