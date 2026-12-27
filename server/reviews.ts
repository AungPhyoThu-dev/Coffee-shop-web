import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from './prisma.ts';

export const PRODUCT_SLUG_NAMES: Record<string, string> = {
  espresso: 'Espresso',
  americano: 'Americano',
  'cafe-latte': 'Café Latte',
  'caramel-macchiato': 'Caramel Macchiato',
  mocha: 'Mocha',
  'cold-brew': 'Cold Brew',
  cappuccino: 'Cappuccino',
  'vanilla-latte': 'Vanilla Latte',
  'butter-croissant': 'Butter Croissant',
  'chocolate-croissant': 'Chocolate Croissant',
  'cinnamon-roll': 'Cinnamon Roll',
  cheesecake: 'Cheesecake',
  'sourdough-bread': 'Sourdough Bread',
  'blueberry-muffin': 'Blueberry Muffin',
  'chocolate-cake': 'Chocolate Cake',
};

const VALID_PRODUCT_SLUGS = new Set(Object.keys(PRODUCT_SLUG_NAMES));

export const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/i;

export const createReviewSchema = z.object({
  productSlug: z
    .string()
    .trim()
    .refine((slug) => VALID_PRODUCT_SLUGS.has(slug), {
      message: 'Selected menu item was not found.',
    }),
  rating: z
    .number()
    .int('Rating must be a whole number.')
    .min(1, 'Please select a rating between 1 and 5.')
    .max(5, 'Please select a rating between 1 and 5.'),
  comment: z
    .string()
    .trim()
    .min(3, 'Please write at least 3 characters for your review.')
    .max(800, 'Review must be 800 characters or fewer.'),
});

export interface SerializedReview {
  id: string;
  productSlug: string;
  productName: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string;
    image: string | null;
  };
  likeCount: number;
  likedByMe: boolean;
  isOwner: boolean;
}

export interface ReviewsResponse {
  reviews: SerializedReview[];
  summary: {
    totalCount: number;
    averageRating: number;
  };
}

export async function listReviews(options: {
  productSlug?: string;
  limit?: number;
  currentUserId: string | null;
}): Promise<ReviewsResponse> {
  const { productSlug, limit, currentUserId } = options;
  const where = productSlug ? { productSlug } : {};

  const take =
    typeof limit === 'number' && Number.isFinite(limit)
      ? Math.max(1, Math.min(50, Math.trunc(limit)))
      : 30;

  const [rows, stats] = await Promise.all([
    prisma.review.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
        _count: {
          select: { likes: true },
        },
        ...(currentUserId
          ? {
              likes: {
                where: { userId: currentUserId },
                select: { id: true },
                take: 1,
              },
            }
          : {}),
      },
    }),
    prisma.review.aggregate({
      where,
      _count: { _all: true },
      _avg: { rating: true },
    }),
  ]);

  const reviews: SerializedReview[] = rows.map((row) => ({
    id: row.id,
    productSlug: row.productSlug,
    productName: PRODUCT_SLUG_NAMES[row.productSlug] ?? row.productSlug,
    rating: row.rating,
    comment: row.comment,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    user: {
      id: row.user.id,
      name: row.user.name,
      image: row.user.image,
    },
    likeCount: row._count.likes,
    likedByMe:
      Boolean(currentUserId) &&
      Array.isArray((row as { likes?: Array<{ id: string }> }).likes) &&
      (row as { likes: Array<{ id: string }> }).likes.length > 0,
    isOwner: Boolean(currentUserId && row.userId === currentUserId),
  }));

  const avgRaw = stats._avg.rating ?? 0;
  return {
    reviews,
    summary: {
      totalCount: stats._count._all,
      averageRating: Math.round(avgRaw * 10) / 10,
    },
  };
}

export async function likeReviewAction(userId: string, reviewId: string): Promise<{
  status: number;
  body: {
    reviewId?: string;
    likeCount?: number;
    likedByMe?: boolean;
    error?: string;
  };
}> {
  const review = await prisma.review.findUnique({
    where: { id: reviewId },
    select: { id: true, userId: true },
  });

  if (!review) {
    return { status: 404, body: { error: 'Review not found.' } };
  }

  if (review.userId === userId) {
    return { status: 403, body: { error: 'You cannot like your own review.' } };
  }

  try {
    await prisma.reviewLike.create({
      data: {
        userId,
        reviewId,
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      const likeCount = await prisma.reviewLike.count({ where: { reviewId } });
      return {
        status: 409,
        body: {
          reviewId,
          likeCount,
          likedByMe: true,
          error: 'You have already liked this review.',
        },
      };
    }
    throw err;
  }

  const likeCount = await prisma.reviewLike.count({ where: { reviewId } });
  return {
    status: 200,
    body: {
      reviewId,
      likeCount,
      likedByMe: true,
    },
  };
}

export async function unlikeReviewAction(userId: string, reviewId: string): Promise<{
  status: number;
  body: {
    reviewId?: string;
    likeCount?: number;
    likedByMe?: boolean;
    error?: string;
  };
}> {
  const review = await prisma.review.findUnique({
    where: { id: reviewId },
    select: { id: true },
  });

  if (!review) {
    return { status: 404, body: { error: 'Review not found.' } };
  }

  await prisma.reviewLike.deleteMany({
    where: {
      userId,
      reviewId,
    },
  });

  const likeCount = await prisma.reviewLike.count({ where: { reviewId } });
  return {
    status: 200,
    body: {
      reviewId,
      likeCount,
      likedByMe: false,
    },
  };
}

export function isValidProductSlug(slug: string): boolean {
  return VALID_PRODUCT_SLUGS.has(slug);
}
