import { useEffect, useState } from 'react';
import { ArrowLeft, Sparkles, Star } from 'lucide-react';
import { formatPrice } from '../data/menu';
import { navigateTo } from '../lib/navigation';
import {
  getCategoryLabel,
  getProductPrimaryImage,
  type AdminProduct,
} from '../lib/products';
import { CustomerReviews } from './CustomerReviews';
import { MenuImage } from './MenuImage';
import { NotFoundPage } from './NotFoundPage';

interface DynamicProductPageProps {
  slug: string;
}

export function DynamicProductPage({ slug }: DynamicProductPageProps) {
  const [product, setProduct] = useState<AdminProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setSelectedIdx(0);
    fetch(`/api/products/${encodeURIComponent(slug)}`, { credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = (await res.json()) as { product?: AdminProduct };
        return data.product ?? null;
      })
      .then((item) => {
        if (active) setProduct(item);
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    void fetch(`/api/products/${encodeURIComponent(slug)}/view`, {
      method: 'POST',
      credentials: 'include',
    }).catch(() => {});
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-canvas">
        <div className="w-6 h-6 rounded-full border-2 border-line border-t-coffee animate-spin" />
      </div>
    );
  }

  if (!product) {
    return <NotFoundPage />;
  }

  const gallery =
    product.images.length > 0
      ? product.images
      : getProductPrimaryImage(product)
        ? [getProductPrimaryImage(product)]
        : [];
  const activeImg = gallery[selectedIdx] ?? gallery[0] ?? '';
  const hasDiscount =
    product.discountPrice !== null && product.discountPrice < product.originalPrice;

  return (
    <div className="bg-canvas min-h-[70vh]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-8 pb-16 lg:pt-12 lg:pb-24">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
          <a
            href="/menu"
            onClick={(e) => {
              e.preventDefault();
              navigateTo('/menu');
            }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-coffee hover:text-coffee-hover transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Menu</span>
          </a>
          <span className="text-xs font-mono text-ink-subtle">SKU: {product.sku}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-6 space-y-4">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl bg-surface-beige border border-line">
              <MenuImage
                src={activeImg}
                alt={product.name}
                category={product.category === 'bakery' ? 'bakery' : 'coffee'}
                label={product.name}
                className="w-full h-full object-cover"
              />
            </div>

            {gallery.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {gallery.map((src, idx) => (
                  <button
                    key={`${src}-${idx}`}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={`aspect-[4/3] overflow-hidden rounded-lg border cursor-pointer ${
                      idx === selectedIdx ? 'border-coffee ring-1 ring-coffee' : 'border-line opacity-75 hover:opacity-100'
                    }`}
                  >
                    <MenuImage src={src} alt={`${product.name} ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-6 lg:pt-2">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="text-xs font-medium text-ink-subtle tracking-wide">
                {getCategoryLabel(product.category)}
              </span>
              {product.isFeatured && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-beige text-coffee text-[11px] font-medium border border-line">
                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                  Featured
                </span>
              )}
              {product.reviewCount > 0 && (
                <span className="inline-flex items-center gap-1 text-xs text-ink-muted tabular-nums">
                  <Star className="w-3.5 h-3.5 text-amber-600 fill-amber-500" aria-hidden="true" />
                  <span className="font-semibold text-ink">
                    {product.averageRating.toFixed(1)}
                  </span>
                  <span className="text-ink-subtle">
                    ({product.reviewCount})
                  </span>
                </span>
              )}
            </div>

            <h1 className="font-display text-4xl font-medium tracking-tight text-ink">
              {product.name}
            </h1>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="text-2xl font-semibold text-coffee tabular-nums">
                {formatPrice(hasDiscount ? product.discountPrice! : product.originalPrice)}
              </span>
              {hasDiscount && (
                <>
                  <span className="text-base text-ink-subtle line-through tabular-nums">
                    {formatPrice(product.originalPrice)}
                  </span>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                    -{product.discountPercent}%
                  </span>
                </>
              )}
            </div>

            <p className="mt-5 text-base text-ink-muted leading-relaxed whitespace-pre-line">
              {product.description}
            </p>

            <div className="mt-7 pt-6 border-t border-line flex items-center gap-4 text-sm">
              <span className="text-ink-subtle">Availability:</span>
              <span
                className={`font-medium ${
                  product.stock === 0
                    ? 'text-red-700'
                    : product.isLowStock
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                }`}
              >
                {product.stock === 0
                  ? 'Out of stock'
                  : product.isLowStock
                    ? `Low stock (${product.stock} left)`
                    : `In stock (${product.stock} available)`}
              </span>
            </div>
          </div>
        </div>

        <section
          aria-label="Customer reviews"
          className="mt-16 pt-10 border-t border-line"
        >
          <CustomerReviews productSlug={product.slug} productName={product.name} />
        </section>
      </div>
    </div>
  );
}
