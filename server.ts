import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  clearSessionCookie,
  hashPassword,
  isAuth,
  loginSchema,
  registerSchema,
  setSessionCookie,
  verifyPassword,
} from './server/auth.ts';
import {
  getDatabaseErrorInfo,
  hasDatabasePlaceholder,
  isDatabaseConfigured,
  prisma,
} from './server/prisma.ts';
import {
  createDbSession,
  deleteDbSession,
  isAllowedRequestOrigin,
  SESSION_COOKIE_NAME,
} from './server/session.ts';
import {
  OBJECT_ID_PATTERN,
  PRODUCT_SLUG_NAMES,
  createReviewSchema,
  isValidProductSlug,
  likeReviewAction,
  listReviews,
  unlikeReviewAction,
} from './server/reviews.ts';
import {
  isCloudinaryConfigured,
  uploadImageToCloudinary,
} from './server/cloudinary.ts';
import {
  getEngagementBySlug,
  getHomepageDiscovery,
  invalidateDiscoveryCache,
  listPublicMenuProducts,
  recordUniqueProductView,
} from './server/discovery.ts';
import {
  OBJECT_ID_REGEX,
  bulkIdsSchema,
  bulkStatusSchema,
  generateUniqueSlug,
  isPrismaUniqueConstraintError,
  listAdminProducts,
  productFlagsSchema,
  productInputSchema,
  serializeProduct,
  uploadImageSchema,
} from './server/products.ts';

const app = express();

// Required so Express emits Secure cookies behind AI Studio's TLS-terminating Nginx proxy
app.set('trust proxy', 1);
const jsonParserSmall = express.json({ limit: '64kb' });
app.use((req, res, next) => {
  if (req.path === '/api/admin/upload-image') {
    next();
    return;
  }
  jsonParserSmall(req, res, next);
});
app.use(cookieParser());

function checkMutationOrigin(req: Request, res: Response): boolean {
  const origin = req.headers.origin;
  if (!origin || !isAllowedRequestOrigin(origin)) {
    res.status(403).json({ error: 'Forbidden request origin.' });
    return false;
  }
  return true;
}

// Health / session check (never throws 401 noise on public homepage browsing)
app.get('/api/auth/me', async (req, res) => {
  if (!isDatabaseConfigured()) {
    res.json({
      authenticated: false,
      user: null,
      configured: false,
    });
    return;
  }

  const user = await isAuth(req);
  res.json({
    authenticated: Boolean(user),
    user,
    configured: true,
  });
});

// Protected profile endpoint verifying auth server-side via isAuth()
app.get('/api/auth/profile', async (req, res) => {
  const user = await isAuth(req);
  if (!user) {
    res.status(401).json({ error: 'Please login first.' });
    return;
  }
  res.json({ user });
});

// Email & password registration
app.post('/api/auth/register', async (req, res) => {
  if (!checkMutationOrigin(req, res)) return;

  if (!isDatabaseConfigured()) {
    res.status(500).json({
      error: hasDatabasePlaceholder()
        ? 'Your DATABASE_URL still uses a placeholder password (such as <db_password> or YOUR_PASSWORD). Update it in Settings → Secrets with your real MongoDB Atlas Database Access password.'
        : 'DATABASE_URL is not configured yet. Add your MongoDB URI in Settings → Secrets.',
    });
    return;
  }

  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstMessage =
      parsed.error.issues[0]?.message ?? 'Please check your registration details.';
    res.status(400).json({ error: firstMessage });
    return;
  }

  const { name, email, password } = parsed.data;

  try {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const hashedPassword = await hashPassword(password);
    const createdUser = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        provider: 'credentials',
        isAdmin: false,
      },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        provider: true,
        isAdmin: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    res.status(201).json({
      user: createdUser,
      message: 'Your account has been created successfully.',
    });
  } catch (err) {
    const info = getDatabaseErrorInfo(err);
    console.error('Register error:', err instanceof Error ? err.message : err);
    res.status(info.status).json({ error: info.message });
  }
});

// Email & password login
app.post('/api/auth/login', async (req, res) => {
  if (!checkMutationOrigin(req, res)) return;

  if (!isDatabaseConfigured()) {
    res.status(500).json({
      error: hasDatabasePlaceholder()
        ? 'Your DATABASE_URL still uses a placeholder password (such as <db_password> or YOUR_PASSWORD). Update it in Settings → Secrets with your real MongoDB Atlas Database Access password.'
        : 'DATABASE_URL is not configured yet. Add your MongoDB URI in Settings → Secrets.',
    });
    return;
  }

  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstMessage = parsed.error.issues[0]?.message ?? 'Invalid email or password.';
    res.status(400).json({ error: firstMessage });
    return;
  }

  const { email, password, rememberMe } = parsed.data;

  try {
    const userRecord = await prisma.user.findUnique({ where: { email } });
    if (!userRecord || !userRecord.password) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const valid = await verifyPassword(password, userRecord.password);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const { rawSessionId } = await createDbSession(userRecord.id);
    setSessionCookie(res, rawSessionId, rememberMe);

    const safeUser = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      image: userRecord.image,
      provider: userRecord.provider,
      isAdmin: Boolean(userRecord.isAdmin),
      createdAt: userRecord.createdAt,
      updatedAt: userRecord.updatedAt,
    };

    res.json({ user: safeUser });
  } catch (err) {
    const info = getDatabaseErrorInfo(err);
    console.error('Login error:', err instanceof Error ? err.message : err);
    res.status(info.status).json({ error: info.message });
  }
});

// Logout
app.post('/api/auth/logout', async (req, res) => {
  if (!checkMutationOrigin(req, res)) return;

  const rawSessionId =
    typeof req.cookies?.[SESSION_COOKIE_NAME] === 'string'
      ? req.cookies[SESSION_COOKIE_NAME]
      : undefined;

  if (isDatabaseConfigured() && rawSessionId) {
    try {
      await deleteDbSession(rawSessionId);
    } catch (err) {
      console.error('Logout DB cleanup error:', err);
    }
  }

  clearSessionCookie(res);
  res.json({ ok: true });
});

// List customer reviews (publicly readable; marks likedByMe/isOwner when signed in)
app.get('/api/reviews', async (req, res) => {
  if (!isDatabaseConfigured()) {
    res.json({
      reviews: [],
      summary: { totalCount: 0, averageRating: 0 },
    });
    return;
  }

  const rawSlug =
    typeof req.query['productSlug'] === 'string'
      ? req.query['productSlug'].trim()
      : undefined;

  if (rawSlug && !isValidProductSlug(rawSlug)) {
    res.status(400).json({ error: 'Selected menu item was not found.' });
    return;
  }

  const rawLimit =
    typeof req.query['limit'] === 'string' ? Number(req.query['limit']) : undefined;

  try {
    const user = await isAuth(req);
    const data = await listReviews({
      productSlug: rawSlug || undefined,
      limit: rawLimit,
      currentUserId: user?.id ?? null,
    });
    res.json(data);
  } catch (err) {
    const info = getDatabaseErrorInfo(err);
    console.error('List reviews error:', err instanceof Error ? err.message : err);
    res.status(info.status).json({ error: info.message });
  }
});

// Create a customer review (authenticated users only)
app.post('/api/reviews', async (req, res) => {
  if (!checkMutationOrigin(req, res)) return;

  if (!isDatabaseConfigured()) {
    res.status(500).json({ error: 'DATABASE_URL is not configured yet.' });
    return;
  }

  const user = await isAuth(req);
  if (!user) {
    res.status(401).json({ error: 'Please login first.' });
    return;
  }

  const parsed = createReviewSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstMessage =
      parsed.error.issues[0]?.message ?? 'Please check your review details.';
    res.status(400).json({ error: firstMessage });
    return;
  }

  const { productSlug, rating, comment } = parsed.data;

  try {
    const created = await prisma.review.create({
      data: {
        productSlug,
        rating,
        comment,
        userId: user.id,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
      },
    });

    invalidateDiscoveryCache();
    res.status(201).json({
      review: {
        id: created.id,
        productSlug: created.productSlug,
        productName: PRODUCT_SLUG_NAMES[created.productSlug] ?? created.productSlug,
        rating: created.rating,
        comment: created.comment,
        createdAt: created.createdAt.toISOString(),
        updatedAt: created.updatedAt.toISOString(),
        user: created.user,
        likeCount: 0,
        likedByMe: false,
        isOwner: true,
      },
    });
  } catch (err) {
    const info = getDatabaseErrorInfo(err);
    console.error('Create review error:', err instanceof Error ? err.message : err);
    res.status(info.status).json({ error: info.message });
  }
});

// Delete own customer review (authenticated owner only)
app.delete('/api/reviews/:reviewId', async (req, res) => {
  if (!checkMutationOrigin(req, res)) return;

  if (!isDatabaseConfigured()) {
    res.status(500).json({ error: 'DATABASE_URL is not configured yet.' });
    return;
  }

  const user = await isAuth(req);
  if (!user) {
    res.status(401).json({ error: 'Please login first.' });
    return;
  }

  const reviewId = req.params.reviewId;
  if (!reviewId || !OBJECT_ID_PATTERN.test(reviewId)) {
    res.status(400).json({ error: 'Invalid review ID.' });
    return;
  }

  try {
    const existing = await prisma.review.findUnique({
      where: { id: reviewId },
      select: { id: true, userId: true },
    });

    if (!existing) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }

    if (existing.userId !== user.id) {
      res.status(403).json({ error: 'You can only delete your own reviews.' });
      return;
    }

    await prisma.review.delete({ where: { id: reviewId } });
    invalidateDiscoveryCache();
    res.json({ ok: true, reviewId });
  } catch (err) {
    const info = getDatabaseErrorInfo(err);
    console.error('Delete review error:', err instanceof Error ? err.message : err);
    res.status(info.status).json({ error: info.message });
  }
});

// Like a review (authenticated, cannot self-like, compound unique prevents duplicates)
app.post('/api/reviews/:reviewId/like', async (req, res) => {
  if (!checkMutationOrigin(req, res)) return;

  if (!isDatabaseConfigured()) {
    res.status(500).json({ error: 'DATABASE_URL is not configured yet.' });
    return;
  }

  const user = await isAuth(req);
  if (!user) {
    res.status(401).json({ error: 'Please login first.' });
    return;
  }

  const reviewId = req.params.reviewId;
  if (!reviewId || !OBJECT_ID_PATTERN.test(reviewId)) {
    res.status(400).json({ error: 'Invalid review ID.' });
    return;
  }

  try {
    const result = await likeReviewAction(user.id, reviewId);
    if (result.status < 400) invalidateDiscoveryCache();
    res.status(result.status).json(result.body);
  } catch (err) {
    const info = getDatabaseErrorInfo(err);
    console.error('Like review error:', err instanceof Error ? err.message : err);
    res.status(info.status).json({ error: info.message });
  }
});

// Unlike a review (authenticated, idempotent & concurrency-safe)
app.delete('/api/reviews/:reviewId/like', async (req, res) => {
  if (!checkMutationOrigin(req, res)) return;

  if (!isDatabaseConfigured()) {
    res.status(500).json({ error: 'DATABASE_URL is not configured yet.' });
    return;
  }

  const user = await isAuth(req);
  if (!user) {
    res.status(401).json({ error: 'Please login first.' });
    return;
  }

  const reviewId = req.params.reviewId;
  if (!reviewId || !OBJECT_ID_PATTERN.test(reviewId)) {
    res.status(400).json({ error: 'Invalid review ID.' });
    return;
  }

  try {
    const result = await unlikeReviewAction(user.id, reviewId);
    if (result.status < 400) invalidateDiscoveryCache();
    res.status(result.status).json(result.body);
  } catch (err) {
    const info = getDatabaseErrorInfo(err);
    console.error('Unlike review error:', err instanceof Error ? err.message : err);
    res.status(info.status).json({ error: info.message });
  }
});

// Helper ensuring only authenticated admins may mutate or manage products
async function requireAdmin(req: Request, res: Response) {
  if (!isDatabaseConfigured()) {
    res.status(500).json({ error: 'DATABASE_URL is not configured yet.' });
    return null;
  }

  const user = await isAuth(req);
  if (!user) {
    res.status(401).json({ error: 'Please login first.' });
    return null;
  }

  if (!user.isAdmin) {
    res.status(403).json({ error: 'Admin access required.' });
    return null;
  }

  return user;
}

const VIEWER_COOKIE_NAME = 'alder_vid';

function parseOptionalNumber(raw: unknown): number | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : undefined;
}

// Public homepage product discovery (Most Popular, Featured, New Arrivals)
app.get('/api/products/discovery', async (req, res) => {
  if (!isDatabaseConfigured()) {
    res.json({
      mostPopular: [],
      featured: [],
      newArrivals: [],
      metricsUsed: [],
    });
    return;
  }

  const rawLimit = parseOptionalNumber(req.query['limit']);
  try {
    const data = await getHomepageDiscovery(rawLimit ?? 4);
    res.json(data);
  } catch (err) {
    const info = getDatabaseErrorInfo(err);
    console.error('Product discovery error:', err instanceof Error ? err.message : err);
    res.status(info.status).json({ error: info.message });
  }
});

// Public menu catalog listing with search, filters, sorting, and pagination
app.get('/api/products', async (req, res) => {
  if (!isDatabaseConfigured()) {
    res.json({
      products: [],
      pagination: { page: 1, pageSize: 9, totalItems: 0, totalPages: 1, hasMore: false },
      filters: { categories: [], priceBounds: { min: 0, max: 20 } },
    });
    return;
  }

  try {
    const data = await listPublicMenuProducts({
      search: typeof req.query['search'] === 'string' ? req.query['search'] : undefined,
      category: typeof req.query['category'] === 'string' ? req.query['category'] : undefined,
      minPrice: parseOptionalNumber(req.query['minPrice']),
      maxPrice: parseOptionalNumber(req.query['maxPrice']),
      minRating: parseOptionalNumber(req.query['minRating']),
      sort: typeof req.query['sort'] === 'string' ? req.query['sort'] : undefined,
      page: parseOptionalNumber(req.query['page']) ?? 1,
      pageSize: parseOptionalNumber(req.query['pageSize']) ?? 9,
    });
    res.json(data);
  } catch (err) {
    const info = getDatabaseErrorInfo(err);
    console.error('List public products error:', err instanceof Error ? err.message : err);
    res.status(info.status).json({ error: info.message });
  }
});

// Deduplicated product view tracking (30-minute window per viewer)
app.post('/api/products/:slug/view', async (req, res) => {
  if (!checkMutationOrigin(req, res)) return;
  if (!isDatabaseConfigured()) {
    res.json({ counted: false });
    return;
  }

  const slug = req.params.slug?.trim();
  if (!slug || slug.length > 100) {
    res.status(400).json({ error: 'Invalid product slug.' });
    return;
  }

  try {
    const user = await isAuth(req);
    let viewerKey: string;
    if (user) {
      viewerKey = `u:${user.id}`;
    } else {
      const existingVid =
        typeof req.cookies?.[VIEWER_COOKIE_NAME] === 'string'
          ? req.cookies[VIEWER_COOKIE_NAME].trim()
          : '';
      if (existingVid && /^[a-f0-9]{32}$/.test(existingVid)) {
        viewerKey = `v:${existingVid}`;
      } else {
        const newVid = crypto.randomBytes(16).toString('hex');
        res.cookie(VIEWER_COOKIE_NAME, newVid, {
          httpOnly: true,
          secure: true,
          sameSite: 'none',
          path: '/',
          maxAge: 30 * 24 * 60 * 60 * 1000,
        });
        viewerKey = `v:${newVid}`;
      }
    }

    const result = await recordUniqueProductView(slug, viewerKey);
    res.json(result);
  } catch (err) {
    console.error('Record product view error:', err instanceof Error ? err.message : err);
    res.json({ counted: false });
  }
});

// Public single-product lookup by slug (for viewing DB-created products on /menu/[slug])
app.get('/api/products/:slug', async (req, res) => {
  if (!isDatabaseConfigured()) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  const slug = req.params.slug?.trim();
  if (!slug) {
    res.status(400).json({ error: 'Invalid product slug.' });
    return;
  }

  try {
    const [product, engagementMap] = await Promise.all([
      prisma.product.findUnique({ where: { slug } }),
      getEngagementBySlug(),
    ]);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    if (!product.isActive || product.status !== 'PUBLISHED') {
      const user = await isAuth(req);
      if (!user?.isAdmin) {
        res.status(404).json({ error: 'Product not found.' });
        return;
      }
    }

    res.json({ product: serializeProduct(product, engagementMap.get(product.slug)) });
  } catch (err) {
    const info = getDatabaseErrorInfo(err);
    console.error('Get public product error:', err instanceof Error ? err.message : err);
    res.status(info.status).json({ error: info.message });
  }
});

// Admin: Cloudinary configuration status
app.get('/api/admin/cloudinary-status', async (req, res) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  res.json({ configured: isCloudinaryConfigured() });
});

// Admin: Signed Cloudinary image upload (allows up to 5 MB JPG/PNG/WebP)
app.post(
  '/api/admin/upload-image',
  express.json({ limit: '8mb' }),
  async (req, res) => {
    if (!checkMutationOrigin(req, res)) return;
    const admin = await requireAdmin(req, res);
    if (!admin) return;

    const parsed = uploadImageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid image upload request.',
      });
      return;
    }

    try {
      const result = await uploadImageToCloudinary(parsed.data.dataUrl);
      res.status(201).json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Image upload failed.';
      const code = (err as Error & { code?: string }).code;
      res.status(code === 'CLOUDINARY_NOT_CONFIGURED' ? 500 : 400).json({
        error: message,
        ...(code ? { code } : {}),
      });
    }
  },
);

// Admin: List products with search, category, status, low-stock filter & pagination
app.get('/api/admin/products', async (req, res) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  try {
    const data = await listAdminProducts({
      search: typeof req.query['search'] === 'string' ? req.query['search'] : undefined,
      category:
        typeof req.query['category'] === 'string' ? req.query['category'] : undefined,
      status: typeof req.query['status'] === 'string' ? req.query['status'] : undefined,
      page: typeof req.query['page'] === 'string' ? Number(req.query['page']) : 1,
      pageSize:
        typeof req.query['pageSize'] === 'string' ? Number(req.query['pageSize']) : 8,
    });
    res.json(data);
  } catch (err) {
    const info = getDatabaseErrorInfo(err);
    console.error('List admin products error:', err instanceof Error ? err.message : err);
    res.status(info.status).json({ error: info.message });
  }
});

// Admin: Get single product by ID
app.get('/api/admin/products/:id', async (req, res) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const id = req.params.id;
  if (!id || !OBJECT_ID_REGEX.test(id)) {
    res.status(400).json({ error: 'Invalid product ID.' });
    return;
  }

  try {
    const [product, engagementMap] = await Promise.all([
      prisma.product.findUnique({ where: { id } }),
      getEngagementBySlug(),
    ]);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product: serializeProduct(product, engagementMap.get(product.slug)) });
  } catch (err) {
    const info = getDatabaseErrorInfo(err);
    console.error('Get admin product error:', err instanceof Error ? err.message : err);
    res.status(info.status).json({ error: info.message });
  }
});

// Admin: Create product
app.post('/api/admin/products', async (req, res) => {
  if (!checkMutationOrigin(req, res)) return;
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const parsed = productInputSchema.safeParse(req.body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    res.status(400).json({
      error: first?.message ?? 'Please check product details.',
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const data = parsed.data;

  try {
    const existingSku = await prisma.product.findUnique({
      where: { sku: data.sku },
      select: { id: true },
    });
    if (existingSku) {
      res.status(409).json({
        error: `SKU "${data.sku}" is already in use. Please enter a unique SKU.`,
        fieldErrors: { sku: ['This SKU is already in use.'] },
      });
      return;
    }

    const slug = await generateUniqueSlug(data.name);

    const resolvedIsActive = data.isActive ?? data.status !== 'INACTIVE';

    const created = await prisma.product.create({
      data: {
        name: data.name,
        slug,
        sku: data.sku,
        category: data.category,
        description: data.description,
        status: data.status,
        isActive: resolvedIsActive,
        images: data.images,
        originalPrice: data.originalPrice,
        discountPrice: data.discountPrice,
        stock: data.stock,
        lowStockThreshold: data.lowStockThreshold,
        isFeatured: data.isFeatured,
        isBestSeller: false,
      },
    });

    invalidateDiscoveryCache();
    res.status(201).json({ product: serializeProduct(created) });
  } catch (err) {
    if (isPrismaUniqueConstraintError(err)) {
      res.status(409).json({ error: 'A product with this SKU or slug already exists.' });
      return;
    }
    const info = getDatabaseErrorInfo(err);
    console.error('Create product error:', err instanceof Error ? err.message : err);
    res.status(info.status).json({ error: info.message });
  }
});

// Admin: Bulk delete products (must come before :id routes)
app.post('/api/admin/products/bulk-delete', async (req, res) => {
  if (!checkMutationOrigin(req, res)) return;
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const parsed = bulkIdsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid selection.',
    });
    return;
  }

  try {
    const result = await prisma.product.deleteMany({
      where: { id: { in: parsed.data.ids } },
    });
    invalidateDiscoveryCache();
    res.json({ ok: true, deletedCount: result.count });
  } catch (err) {
    const info = getDatabaseErrorInfo(err);
    console.error('Bulk delete products error:', err instanceof Error ? err.message : err);
    res.status(info.status).json({ error: info.message });
  }
});

// Admin: Bulk status update
app.patch('/api/admin/products/bulk-status', async (req, res) => {
  if (!checkMutationOrigin(req, res)) return;
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const parsed = bulkStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid bulk status request.',
    });
    return;
  }

  try {
    const result = await prisma.product.updateMany({
      where: { id: { in: parsed.data.ids } },
      data: {
        status: parsed.data.status,
        isActive: parsed.data.status !== 'INACTIVE',
      },
    });
    invalidateDiscoveryCache();
    res.json({ ok: true, updatedCount: result.count });
  } catch (err) {
    const info = getDatabaseErrorInfo(err);
    console.error('Bulk status update error:', err instanceof Error ? err.message : err);
    res.status(info.status).json({ error: info.message });
  }
});

// Admin: Quick toggle isFeatured / isActive flags
app.patch('/api/admin/products/:id/flags', async (req, res) => {
  if (!checkMutationOrigin(req, res)) return;
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const id = req.params.id;
  if (!id || !OBJECT_ID_REGEX.test(id)) {
    res.status(400).json({ error: 'Invalid product ID.' });
    return;
  }

  const parsed = productFlagsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid flag update request.',
    });
    return;
  }

  try {
    const current = await prisma.product.findUnique({ where: { id } });
    if (!current) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const updateData: { isFeatured?: boolean; isActive?: boolean; status?: 'PUBLISHED' } = {};
    if (parsed.data.isFeatured !== undefined) {
      updateData.isFeatured = parsed.data.isFeatured;
    }
    if (parsed.data.isActive !== undefined) {
      updateData.isActive = parsed.data.isActive;
      if (parsed.data.isActive && current.status === 'INACTIVE') {
        updateData.status = 'PUBLISHED';
      }
    }

    const [updated, engagementMap] = await Promise.all([
      prisma.product.update({
        where: { id },
        data: updateData,
      }),
      getEngagementBySlug(),
    ]);

    invalidateDiscoveryCache();
    res.json({ product: serializeProduct(updated, engagementMap.get(updated.slug)) });
  } catch (err) {
    const info = getDatabaseErrorInfo(err);
    console.error('Update product flags error:', err instanceof Error ? err.message : err);
    res.status(info.status).json({ error: info.message });
  }
});

// Admin: Update product
app.patch('/api/admin/products/:id', async (req, res) => {
  if (!checkMutationOrigin(req, res)) return;
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const id = req.params.id;
  if (!id || !OBJECT_ID_REGEX.test(id)) {
    res.status(400).json({ error: 'Invalid product ID.' });
    return;
  }

  const parsed = productInputSchema.safeParse(req.body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    res.status(400).json({
      error: first?.message ?? 'Please check product details.',
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const data = parsed.data;

  try {
    const current = await prisma.product.findUnique({ where: { id } });
    if (!current) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    if (data.sku !== current.sku) {
      const existingSku = await prisma.product.findUnique({
        where: { sku: data.sku },
        select: { id: true },
      });
      if (existingSku && existingSku.id !== id) {
        res.status(409).json({
          error: `SKU "${data.sku}" is already in use. Please enter a unique SKU.`,
          fieldErrors: { sku: ['This SKU is already in use.'] },
        });
        return;
      }
    }

    const resolvedIsActive =
      data.isActive ??
      (data.status === 'INACTIVE'
        ? false
        : data.status === 'PUBLISHED'
          ? true
          : current.isActive);

    const [updated, engagementMap] = await Promise.all([
      prisma.product.update({
        where: { id },
        data: {
          name: data.name,
          sku: data.sku,
          category: data.category,
          description: data.description,
          status: data.status,
          isActive: resolvedIsActive,
          images: data.images,
          originalPrice: data.originalPrice,
          discountPrice: data.discountPrice,
          stock: data.stock,
          lowStockThreshold: data.lowStockThreshold,
          isFeatured: data.isFeatured,
        },
      }),
      getEngagementBySlug(),
    ]);

    invalidateDiscoveryCache();
    res.json({ product: serializeProduct(updated, engagementMap.get(updated.slug)) });
  } catch (err) {
    if (isPrismaUniqueConstraintError(err)) {
      res.status(409).json({ error: 'A product with this SKU already exists.' });
      return;
    }
    const info = getDatabaseErrorInfo(err);
    console.error('Update product error:', err instanceof Error ? err.message : err);
    res.status(info.status).json({ error: info.message });
  }
});

// Admin: Delete single product
app.delete('/api/admin/products/:id', async (req, res) => {
  if (!checkMutationOrigin(req, res)) return;
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const id = req.params.id;
  if (!id || !OBJECT_ID_REGEX.test(id)) {
    res.status(400).json({ error: 'Invalid product ID.' });
    return;
  }

  try {
    const existing = await prisma.product.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    await prisma.product.delete({ where: { id } });
    invalidateDiscoveryCache();
    res.json({ ok: true, id });
  } catch (err) {
    const info = getDatabaseErrorInfo(err);
    console.error('Delete product error:', err instanceof Error ? err.message : err);
    res.status(info.status).json({ error: info.message });
  }
});

// Return clean JSON for oversized or malformed request bodies
app.use(
  (
    err: { type?: string; status?: number; message?: string },
    req: Request,
    res: Response,
    next: express.NextFunction,
  ) => {
    if (err?.type === 'entity.too.large') {
      res.status(413).json({
        error:
          req.path === '/api/admin/upload-image'
            ? 'Image size must be 5 MB or smaller.'
            : 'Request payload is too large.',
      });
      return;
    }
    if (err?.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    next(err);
  },
);

async function startServer() {
  const port = Number(process.env['PORT'] || 3000);

  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve('dist');
    app.use(express.static(distPath));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Alder Café server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
