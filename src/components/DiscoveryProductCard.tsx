import { ArrowUpRight, Sparkles, Star, TrendingUp } from 'lucide-react';
import { formatPrice } from '../data/menu';
import { navigateTo } from '../lib/navigation';
import {
  getCategoryLabel,
  getProductPrimaryImage,
  type DiscoveryProduct,
} from '../lib/products';
import { MenuImage } from './MenuImage';

export type DiscoveryBadgeVariant = 'popular' | 'featured' | 'new' | 'none';

interface DiscoveryProductCardProps {
  product: DiscoveryProduct;
  badge?: DiscoveryBadgeVariant;
}

export function DiscoveryProductCard({
  product,
  badge = 'none',
}: DiscoveryProductCardProps) {
  const imageSrc = getProductPrimaryImage(product);
  const hasDiscount =
    product.discountPercent > 0 &&
    product.discountPrice !== null &&
    product.discountPrice < product.originalPrice;
  const currentPrice = hasDiscount ? product.discountPrice! : product.originalPrice;
  const href = `/menu/${encodeURIComponent(product.slug)}`;

  const resolvedBadge: DiscoveryBadgeVariant =
    badge !== 'none'
      ? badge
      : product.isFeatured
        ? 'featured'
        : product.isNew
          ? 'new'
          : 'none';

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigateTo(href);
  };

  return (
    <a
      href={href}
      onClick={handleClick}
      className="group flex flex-col h-full rounded-2xl bg-surface border border-line overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-coffee/35 hover:shadow-[0_16px_34px_-22px_rgba(42,30,23,0.28)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee"
    >
      {/* Image */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-beige shrink-0">
        <MenuImage
          src={imageSrc}
          alt={product.name}
          category={product.category === 'bakery' ? 'bakery' : 'coffee'}
          label={product.name}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />

        {/* Top-left merchandising / discovery badge */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          {resolvedBadge === 'popular' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-coffee text-cream text-[11px] font-medium shadow-sm">
              <TrendingUp className="w-3 h-3" aria-hidden="true" />
              Popular
            </span>
          )}
          {resolvedBadge === 'featured' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface/95 text-coffee border border-line text-[11px] font-medium shadow-sm backdrop-blur-xs">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              Featured
            </span>
          )}
          {resolvedBadge === 'new' && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-emerald-800 text-cream text-[11px] font-medium shadow-sm">
              New
            </span>
          )}
        </div>

        {/* Top-right exact discount badge */}
        {hasDiscount && (
          <span className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-emerald-700 text-white text-[11px] font-semibold tabular-nums shadow-sm">
            -{product.discountPercent}%
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-ink-subtle uppercase tracking-wide">
              {getCategoryLabel(product.category)}
            </p>
            <h3 className="mt-0.5 font-display text-lg font-medium text-ink leading-snug line-clamp-1 group-hover:text-coffee transition-colors">
              {product.name}
            </h3>
          </div>

          <ArrowUpRight
            className="w-4 h-4 text-ink-subtle group-hover:text-coffee shrink-0 mt-1 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </div>

        <p className="mt-2 text-xs sm:text-sm text-ink-muted leading-relaxed line-clamp-2">
          {product.description}
        </p>

        {/* Footer: Rating + Pricing */}
        <div className="mt-auto pt-4 flex items-end justify-between gap-3 border-t border-line/70">
          <div className="min-w-0">
            {product.reviewCount > 0 ? (
              <div className="inline-flex items-center gap-1 text-xs text-ink-muted tabular-nums">
                <Star
                  className="w-3.5 h-3.5 text-amber-600 fill-amber-500 shrink-0"
                  aria-hidden="true"
                />
                <span className="font-semibold text-ink">
                  {product.averageRating.toFixed(1)}
                </span>
                <span className="text-ink-subtle">
                  ({product.reviewCount})
                </span>
              </div>
            ) : (
              <span className="text-xs text-ink-subtle">No reviews yet</span>
            )}
          </div>

          <div className="text-right shrink-0">
            <div className="flex items-baseline justify-end gap-1.5 tabular-nums">
              {hasDiscount && (
                <span className="text-xs text-ink-subtle line-through">
                  {formatPrice(product.originalPrice)}
                </span>
              )}
              <span className="text-base font-semibold text-coffee">
                {formatPrice(currentPrice)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </a>
  );
}

export function DiscoveryProductSkeleton() {
  return (
    <div className="flex flex-col rounded-2xl bg-surface border border-line overflow-hidden animate-pulse">
      <div className="aspect-[4/3] w-full bg-surface-beige" />
      <div className="p-4 sm:p-5 space-y-3">
        <div className="h-3 w-16 rounded bg-surface-beige" />
        <div className="h-5 w-3/4 rounded bg-surface-beige" />
        <div className="space-y-1.5">
          <div className="h-3 w-full rounded bg-surface-beige/80" />
          <div className="h-3 w-2/3 rounded bg-surface-beige/80" />
        </div>
        <div className="pt-3 border-t border-line/60 flex items-center justify-between">
          <div className="h-3.5 w-14 rounded bg-surface-beige" />
          <div className="h-5 w-12 rounded bg-surface-beige" />
        </div>
      </div>
    </div>
  );
}
