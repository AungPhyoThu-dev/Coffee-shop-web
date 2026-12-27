import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  FileText,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatPrice } from '../../data/menu';
import { navigateTo } from '../../lib/navigation';
import {
  CATEGORY_OPTIONS,
  computeDiscountPercent,
  getCategoryLabel,
  getProductPrimaryImage,
  getStatusMeta,
  type AdminProduct,
  type ProductCategory,
  type ProductStatus,
} from '../../lib/products';
import { MenuImage } from '../MenuImage';
import { ProductImageUploader } from './ProductImageUploader';

interface AdminProductFormPageProps {
  productId?: string;
}

interface FormErrors {
  name?: string;
  sku?: string;
  category?: string;
  description?: string;
  originalPrice?: string;
  discountPrice?: string;
  stock?: string;
  lowStockThreshold?: string;
  images?: string;
}

export function AdminProductFormPage({ productId }: AdminProductFormPageProps) {
  const isEdit = Boolean(productId);

  const [loading, setLoading] = useState(isEdit);
  const [submittingStatus, setSubmittingStatus] = useState<ProductStatus | null>(null);
  const [cloudinaryConfigured, setCloudinaryConfigured] = useState<boolean | null>(null);
  const [productSlug, setProductSlug] = useState('');

  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('coffee');
  const [sku, setSku] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProductStatus>('DRAFT');
  const [isActive, setIsActive] = useState(true);
  const [images, setImages] = useState<string[]>([]);
  const [originalPrice, setOriginalPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');
  const [stock, setStock] = useState('12');
  const [lowStockThreshold, setLowStockThreshold] = useState('5');
  const [isFeatured, setIsFeatured] = useState(false);
  const [metrics, setMetrics] = useState<{
    popularityScore: number;
    viewCount: number;
    reviewCount: number;
    averageRating: number;
    reviewLikes: number;
  } | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/cloudinary-status', { credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as { configured?: boolean };
        setCloudinaryConfigured(Boolean(data.configured));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!productId) return;
    let active = true;
    setLoading(true);
    fetch(`/api/admin/products/${encodeURIComponent(productId)}`, {
      credentials: 'include',
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as {
          product?: AdminProduct;
          error?: string;
        };
        if (!res.ok || !data.product) {
          throw new Error(data.error || 'Could not load product.');
        }
        return data.product;
      })
      .then((product) => {
        if (!active) return;
        setProductSlug(product.slug);
        setName(product.name);
        setCategory(product.category);
        setSku(product.sku);
        setDescription(product.description);
        setStatus(product.status);
        setIsActive(Boolean(product.isActive));
        setImages(product.images);
        setOriginalPrice(String(product.originalPrice));
        setDiscountPrice(
          product.discountPrice !== null ? String(product.discountPrice) : '',
        );
        setStock(String(product.stock));
        setLowStockThreshold(String(product.lowStockThreshold));
        setIsFeatured(product.isFeatured);
        setMetrics({
          popularityScore: product.popularityScore ?? 0,
          viewCount: product.viewCount ?? 0,
          reviewCount: product.reviewCount ?? 0,
          averageRating: product.averageRating ?? 0,
          reviewLikes: product.reviewLikes ?? 0,
        });
      })
      .catch((err) => {
        if (!active) return;
        toast.error(err instanceof Error ? err.message : 'Product not found.');
        navigateTo('/admin/products', { replace: true });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [productId]);

  const parsedOriginal = Number(originalPrice);
  const parsedDiscount = discountPrice.trim() === '' ? null : Number(discountPrice);
  const parsedStock = Number(stock);
  const parsedThreshold = Number(lowStockThreshold);

  const discountPercent = computeDiscountPercent(parsedOriginal, parsedDiscount);
  const isLowStockPreview =
    Number.isFinite(parsedStock) &&
    Number.isFinite(parsedThreshold) &&
    parsedStock <= parsedThreshold;

  const previewImage =
    images[0] || (productSlug ? getProductPrimaryImage({ images: [], slug: productSlug }) : '');

  const validateClient = (): FormErrors => {
    const next: FormErrors = {};
    if (name.trim().length < 2) {
      next.name = 'Product name must be at least 2 characters.';
    }
    const cleanSku = sku.trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9-_]{1,39}$/.test(cleanSku)) {
      next.sku = 'Use 2–40 letters, numbers, hyphens, or underscores.';
    }
    if (description.trim().length < 10) {
      next.description = 'Description must be at least 10 characters.';
    }
    if (!Number.isFinite(parsedOriginal) || parsedOriginal <= 0) {
      next.originalPrice = 'Enter a valid price greater than 0.';
    }
    if (parsedDiscount !== null) {
      if (!Number.isFinite(parsedDiscount) || parsedDiscount <= 0) {
        next.discountPrice = 'Discount price must be greater than 0.';
      } else if (Number.isFinite(parsedOriginal) && parsedDiscount >= parsedOriginal) {
        next.discountPrice = 'Discount price must be lower than original price.';
      }
    }
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      next.stock = 'Stock must be 0 or a positive whole number.';
    }
    if (!Number.isInteger(parsedThreshold) || parsedThreshold < 0) {
      next.lowStockThreshold = 'Threshold must be 0 or a positive whole number.';
    }
    if (images.length > 4) {
      next.images = 'You can add up to 4 images.';
    }
    return next;
  };

  const handleSave = async (targetStatus: ProductStatus) => {
    if (submittingStatus) return;
    setGeneralError(null);
    const clientErrors = validateClient();
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) {
      toast.error('Please fix the highlighted fields.');
      return;
    }

    setSubmittingStatus(targetStatus);
    const payload = {
      name: name.trim(),
      category,
      sku: sku.trim().toUpperCase(),
      description: description.trim(),
      status: targetStatus,
      isActive: targetStatus === 'INACTIVE' ? false : isActive,
      images,
      originalPrice: parsedOriginal,
      discountPrice: parsedDiscount,
      stock: parsedStock,
      lowStockThreshold: parsedThreshold,
      isFeatured,
    };

    try {
      const res = await fetch(
        isEdit ? `/api/admin/products/${encodeURIComponent(productId!)}` : '/api/admin/products',
        {
          method: isEdit ? 'PATCH' : 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      );

      const data = (await res.json().catch(() => ({}))) as {
        product?: AdminProduct;
        error?: string;
        fieldErrors?: Record<string, string[] | undefined>;
      };

      if (!res.ok || !data.product) {
        if (data.fieldErrors) {
          const mapped: FormErrors = {};
          for (const [key, list] of Object.entries(data.fieldErrors)) {
            if (list && list[0]) {
              mapped[key as keyof FormErrors] = list[0];
            }
          }
          setErrors(mapped);
        }
        throw new Error(data.error || 'Could not save product.');
      }

      setStatus(data.product.status);
      toast.success(
        isEdit
          ? 'Product updated successfully.'
          : targetStatus === 'PUBLISHED'
            ? 'Product published successfully.'
            : 'Product saved as draft.',
      );
      navigateTo('/admin/products');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save product.';
      setGeneralError(msg);
      toast.error(msg);
    } finally {
      setSubmittingStatus(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[65vh] bg-canvas flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-ink-muted">
          <div className="w-6 h-6 rounded-full border-2 border-line border-t-coffee animate-spin" />
          <p className="text-sm">Loading product…</p>
        </div>
      </div>
    );
  }

  const activeStatusMeta = getStatusMeta(status);

  return (
    <section className="min-h-[80vh] bg-canvas py-8 sm:py-12 px-5 sm:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Top bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <a
              href="/admin/products"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('/admin/products');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-coffee hover:underline underline-offset-4 mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Products</span>
            </a>
            <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">
              {isEdit ? 'Edit Product' : 'Add Product'}
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              {isEdit
                ? 'Update product pricing, inventory, imagery, and catalog visibility.'
                : 'Create a new coffee, bakery, tea, or seasonal item for Alder Café.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={submittingStatus !== null}
              onClick={() => void handleSave('DRAFT')}
              className="inline-flex items-center gap-2 h-10 px-4 text-sm font-medium text-ink bg-surface border border-line hover:bg-surface-beige rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              <FileText className="w-4 h-4 text-ink-muted" aria-hidden="true" />
              <span>{submittingStatus === 'DRAFT' ? 'Saving…' : 'Save as Draft'}</span>
            </button>
            <button
              type="button"
              disabled={submittingStatus !== null}
              onClick={() => void handleSave('PUBLISHED')}
              className="inline-flex items-center gap-2 h-10 px-5 text-sm font-medium text-cream bg-coffee hover:bg-coffee-hover rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>
                {submittingStatus === 'PUBLISHED'
                  ? 'Publishing…'
                  : isEdit && status === 'PUBLISHED'
                    ? 'Save & Publish'
                    : 'Publish Product'}
              </span>
            </button>
          </div>
        </div>

        {generalError && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {generalError}
          </div>
        )}

        {/* Two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left column — Core product fields */}
          <div className="lg:col-span-8 space-y-6">
            {/* Basic Information */}
            <div className="rounded-2xl border border-line bg-surface p-6 sm:p-7 shadow-[0_10px_28px_-22px_rgba(42,30,23,0.16)] space-y-5">
              <div>
                <h2 className="font-display text-lg font-medium text-ink">
                  Product Information
                </h2>
                <p className="text-xs text-ink-subtle mt-0.5">
                  Core details displayed across the menu and product table.
                </p>
              </div>

              <div>
                <label htmlFor="prod-name" className="block text-sm font-medium text-ink mb-1.5">
                  Product name
                </label>
                <input
                  id="prod-name"
                  type="text"
                  maxLength={120}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  placeholder="e.g. Honey Oat Latte"
                  className="w-full h-11 px-3.5 text-sm bg-canvas border border-line rounded-lg text-ink placeholder:text-ink-subtle focus:outline-none focus:border-coffee"
                />
                {errors.name && <p className="mt-1 text-xs text-red-700">{errors.name}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prod-category" className="block text-sm font-medium text-ink mb-1.5">
                    Category
                  </label>
                  <select
                    id="prod-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategory)}
                    className="w-full h-11 px-3.5 text-sm bg-canvas border border-line rounded-lg text-ink focus:outline-none focus:border-coffee cursor-pointer"
                  >
                    {CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="prod-sku" className="block text-sm font-medium text-ink mb-1.5">
                    SKU <span className="text-xs font-normal text-ink-subtle">(unique)</span>
                  </label>
                  <input
                    id="prod-sku"
                    type="text"
                    maxLength={40}
                    value={sku}
                    onChange={(e) => {
                      setSku(e.target.value.toUpperCase());
                      setErrors((prev) => ({ ...prev, sku: undefined }));
                    }}
                    placeholder="e.g. ALD-HOL-016"
                    className="w-full h-11 px-3.5 text-sm font-mono bg-canvas border border-line rounded-lg text-ink placeholder:text-ink-subtle focus:outline-none focus:border-coffee"
                  />
                  {errors.sku && <p className="mt-1 text-xs text-red-700">{errors.sku}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="prod-description" className="block text-sm font-medium text-ink mb-1.5">
                  Description
                </label>
                <textarea
                  id="prod-description"
                  rows={4}
                  maxLength={2000}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setErrors((prev) => ({ ...prev, description: undefined }));
                  }}
                  placeholder="Describe tasting notes, ingredients, roast profile, or baking style..."
                  className="w-full px-3.5 py-2.5 text-sm bg-canvas border border-line rounded-lg text-ink placeholder:text-ink-subtle focus:outline-none focus:border-coffee resize-y"
                />
                <div className="mt-1 flex items-center justify-between">
                  {errors.description ? (
                    <p className="text-xs text-red-700">{errors.description}</p>
                  ) : (
                    <span />
                  )}
                  <span className="text-[11px] text-ink-subtle tabular-nums">
                    {description.length}/2000
                  </span>
                </div>
              </div>
            </div>

            {/* Images */}
            <div className="rounded-2xl border border-line bg-surface p-6 sm:p-7 shadow-[0_10px_28px_-22px_rgba(42,30,23,0.16)] space-y-4">
              <div>
                <h2 className="font-display text-lg font-medium text-ink">
                  Product Images
                </h2>
                <p className="text-xs text-ink-subtle mt-0.5">
                  Upload up to 4 Cloudinary images or paste URLs. Drag to reorder.
                </p>
              </div>

              <ProductImageUploader
                images={images}
                onChange={setImages}
                cloudinaryConfigured={cloudinaryConfigured}
                error={errors.images}
              />
            </div>

            {/* Pricing */}
            <div className="rounded-2xl border border-line bg-surface p-6 sm:p-7 shadow-[0_10px_28px_-22px_rgba(42,30,23,0.16)] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-medium text-ink">Pricing</h2>
                  <p className="text-xs text-ink-subtle mt-0.5">
                    Set an optional discount price to calculate savings automatically.
                  </p>
                </div>
                {discountPercent > 0 && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold tabular-nums">
                    {discountPercent}% OFF
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="prod-original-price" className="block text-sm font-medium text-ink mb-1.5">
                    Original price ($)
                  </label>
                  <input
                    id="prod-original-price"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={originalPrice}
                    onChange={(e) => {
                      setOriginalPrice(e.target.value);
                      setErrors((prev) => ({ ...prev, originalPrice: undefined, discountPrice: undefined }));
                    }}
                    placeholder="5.50"
                    className="w-full h-11 px-3.5 text-sm tabular-nums bg-canvas border border-line rounded-lg text-ink placeholder:text-ink-subtle focus:outline-none focus:border-coffee"
                  />
                  {errors.originalPrice && (
                    <p className="mt-1 text-xs text-red-700">{errors.originalPrice}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="prod-discount-price" className="block text-sm font-medium text-ink mb-1.5">
                    Discount price ($)
                  </label>
                  <input
                    id="prod-discount-price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={discountPrice}
                    onChange={(e) => {
                      setDiscountPrice(e.target.value);
                      setErrors((prev) => ({ ...prev, discountPrice: undefined }));
                    }}
                    placeholder="Optional"
                    className="w-full h-11 px-3.5 text-sm tabular-nums bg-canvas border border-line rounded-lg text-ink placeholder:text-ink-subtle focus:outline-none focus:border-coffee"
                  />
                  {errors.discountPrice && (
                    <p className="mt-1 text-xs text-red-700">{errors.discountPrice}</p>
                  )}
                </div>

                <div>
                  <p className="block text-sm font-medium text-ink mb-1.5">
                    Calculated discount
                  </p>
                  <div className="h-11 px-3.5 flex items-center rounded-lg border border-line bg-surface-beige/60 text-sm font-semibold text-coffee tabular-nums">
                    {discountPercent > 0 ? `${discountPercent}% off` : 'No discount'}
                  </div>
                </div>
              </div>
            </div>

            {/* Inventory */}
            <div className="rounded-2xl border border-line bg-surface p-6 sm:p-7 shadow-[0_10px_28px_-22px_rgba(42,30,23,0.16)] space-y-5">
              <div>
                <h2 className="font-display text-lg font-medium text-ink">Inventory</h2>
                <p className="text-xs text-ink-subtle mt-0.5">
                  Track available quantity and receive low-stock alerts in your product table.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prod-stock" className="block text-sm font-medium text-ink mb-1.5">
                    Stock quantity
                  </label>
                  <input
                    id="prod-stock"
                    type="number"
                    step="1"
                    min="0"
                    value={stock}
                    onChange={(e) => {
                      setStock(e.target.value);
                      setErrors((prev) => ({ ...prev, stock: undefined }));
                    }}
                    className="w-full h-11 px-3.5 text-sm tabular-nums bg-canvas border border-line rounded-lg text-ink focus:outline-none focus:border-coffee"
                  />
                  {errors.stock && <p className="mt-1 text-xs text-red-700">{errors.stock}</p>}
                </div>

                <div>
                  <label htmlFor="prod-low-stock" className="block text-sm font-medium text-ink mb-1.5">
                    Low-stock threshold
                  </label>
                  <input
                    id="prod-low-stock"
                    type="number"
                    step="1"
                    min="0"
                    value={lowStockThreshold}
                    onChange={(e) => {
                      setLowStockThreshold(e.target.value);
                      setErrors((prev) => ({ ...prev, lowStockThreshold: undefined }));
                    }}
                    className="w-full h-11 px-3.5 text-sm tabular-nums bg-canvas border border-line rounded-lg text-ink focus:outline-none focus:border-coffee"
                  />
                  {errors.lowStockThreshold && (
                    <p className="mt-1 text-xs text-red-700">{errors.lowStockThreshold}</p>
                  )}
                </div>
              </div>

              {isLowStockPreview && (
                <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    This product will be flagged as <strong>Low Stock</strong> in Product Management.
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right column — Status, Highlights & Live Preview */}
          <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            {/* Status */}
            <div className="rounded-2xl border border-line bg-surface p-6 shadow-[0_10px_28px_-22px_rgba(42,30,23,0.16)] space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-medium text-ink">Status</h2>
                <span
                  className={`inline-flex px-2.5 py-0.5 rounded-md border text-[11px] font-medium ${activeStatusMeta.badgeClass}`}
                >
                  {activeStatusMeta.label}
                </span>
              </div>

              <select
                aria-label="Product status"
                value={status}
                onChange={(e) => {
                  const next = e.target.value as ProductStatus;
                  setStatus(next);
                  if (next === 'INACTIVE') setIsActive(false);
                  else if (next === 'PUBLISHED') setIsActive(true);
                }}
                className="w-full h-11 px-3.5 text-sm bg-canvas border border-line rounded-lg text-ink focus:outline-none focus:border-coffee cursor-pointer"
              >
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
                <option value="INACTIVE">Inactive</option>
              </select>

              <div className="pt-2 border-t border-line">
                <label className="flex items-start justify-between gap-3 cursor-pointer select-none">
                  <div>
                    <span className="text-sm font-medium text-ink inline-flex items-center gap-1.5">
                      <Eye className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      Active on Storefront
                    </span>
                    <p className="text-xs text-ink-subtle mt-0.5">
                      Hide this product from Homepage and Menu when turned off.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => {
                      const nextActive = e.target.checked;
                      setIsActive(nextActive);
                      if (!nextActive && status === 'PUBLISHED') {
                        setStatus('INACTIVE');
                      } else if (nextActive && status === 'INACTIVE') {
                        setStatus('PUBLISHED');
                      }
                    }}
                    className="mt-1 w-4 h-4 rounded border-line accent-coffee cursor-pointer"
                  />
                </label>
              </div>

              {isEdit && (
                <button
                  type="button"
                  disabled={submittingStatus !== null}
                  onClick={() => void handleSave(status)}
                  className="w-full h-10 text-sm font-medium text-cream bg-coffee hover:bg-coffee-hover rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submittingStatus ? 'Saving…' : 'Save Changes'}
                </button>
              )}
            </div>

            {/* Merchandising options */}
            <div className="rounded-2xl border border-line bg-surface p-6 shadow-[0_10px_28px_-22px_rgba(42,30,23,0.16)] space-y-4">
              <h2 className="font-display text-lg font-medium text-ink">
                Highlights
              </h2>

              <label className="flex items-start justify-between gap-3 cursor-pointer select-none">
                <div>
                  <span className="text-sm font-medium text-ink inline-flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-coffee" aria-hidden="true" />
                    Featured Product
                  </span>
                  <p className="text-xs text-ink-subtle mt-0.5">
                    Include in the Homepage Featured Products section.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-line accent-coffee cursor-pointer"
                />
              </label>

              <p className="pt-3 border-t border-line text-xs text-ink-subtle leading-relaxed">
                Most Popular products are ranked automatically from real guest views, reviews, ratings, and review likes.
              </p>
            </div>

            {/* Real popularity summary (edit mode only) */}
            {isEdit && metrics && (
              <div className="rounded-2xl border border-line bg-surface p-6 shadow-[0_10px_28px_-22px_rgba(42,30,23,0.16)] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-medium text-ink inline-flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-coffee" aria-hidden="true" />
                    Popularity Score
                  </h2>
                  <span className="text-base font-semibold text-coffee tabular-nums">
                    {metrics.popularityScore.toFixed(1)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-lg bg-canvas border border-line p-2.5">
                    <p className="text-ink-subtle">Unique views</p>
                    <p className="font-semibold text-ink tabular-nums mt-0.5">
                      {metrics.viewCount}
                    </p>
                  </div>
                  <div className="rounded-lg bg-canvas border border-line p-2.5">
                    <p className="text-ink-subtle">Reviews</p>
                    <p className="font-semibold text-ink tabular-nums mt-0.5">
                      {metrics.reviewCount}
                    </p>
                  </div>
                  <div className="rounded-lg bg-canvas border border-line p-2.5">
                    <p className="text-ink-subtle">Avg rating</p>
                    <p className="font-semibold text-ink tabular-nums mt-0.5">
                      {metrics.reviewCount > 0 ? `${metrics.averageRating.toFixed(1)} / 5` : '—'}
                    </p>
                  </div>
                  <div className="rounded-lg bg-canvas border border-line p-2.5">
                    <p className="text-ink-subtle">Review likes</p>
                    <p className="font-semibold text-ink tabular-nums mt-0.5">
                      {metrics.reviewLikes}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Live Product Preview */}
            <div className="rounded-2xl border border-line bg-surface p-6 shadow-[0_10px_28px_-22px_rgba(42,30,23,0.16)] space-y-4">
              <h2 className="font-display text-lg font-medium text-ink">
                Live Preview
              </h2>

              <div className="rounded-xl border border-line overflow-hidden bg-canvas">
                <div className="relative aspect-[4/3] bg-surface-beige">
                  <MenuImage
                    src={previewImage}
                    alt={name || 'Product preview'}
                    category={category === 'bakery' ? 'bakery' : 'coffee'}
                    label={name || 'Preview'}
                    className="w-full h-full object-cover"
                  />
                  {discountPercent > 0 && (
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-emerald-700 text-white text-[11px] font-semibold">
                      -{discountPercent}%
                    </span>
                  )}
                </div>

                <div className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-ink-subtle uppercase tracking-wide">
                        {getCategoryLabel(category)}
                      </p>
                      <h3 className="font-display text-base font-medium text-ink truncate">
                        {name.trim() || 'Untitled Product'}
                      </h3>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold text-coffee tabular-nums">
                        {Number.isFinite(parsedOriginal) && parsedOriginal > 0
                          ? formatPrice(
                              discountPercent > 0 && parsedDiscount !== null
                                ? parsedDiscount
                                : parsedOriginal,
                            )
                          : '$0.00'}
                      </p>
                      {discountPercent > 0 && (
                        <p className="text-[11px] text-ink-subtle line-through tabular-nums">
                          {formatPrice(parsedOriginal)}
                        </p>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-ink-muted line-clamp-2 leading-relaxed">
                    {description.trim() || 'Product description preview will appear here.'}
                  </p>

                  <div className="pt-2 border-t border-line flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono text-ink-subtle">
                      {sku.trim() || 'SKU-PREVIEW'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isFeatured && (
                        <span className="px-1.5 py-0.5 rounded bg-surface-beige text-coffee font-medium">
                          Featured
                        </span>
                      )}
                      {!isActive && (
                        <span className="px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 font-medium">
                          Hidden
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
