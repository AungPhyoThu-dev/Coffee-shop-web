import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { formatPrice, getRelatedProducts, type MenuItem } from '../data/menu';
import { navigateTo } from '../lib/navigation';
import { CustomerReviews } from './CustomerReviews';
import { MenuCard } from './MenuCard';
import { MenuImage } from './MenuImage';

interface ProductDetailPageProps {
  item: MenuItem;
}

export function ProductDetailPage({ item }: ProductDetailPageProps) {
  const gallery =
    item.gallery && item.gallery.length > 0
      ? item.gallery
      : [{ src: item.image, alt: item.imageAlt }];

  const defaultSizeIndex = item.sizes
    ? Math.max(
        0,
        item.sizes.findIndex((s) => s.price === item.price),
      )
    : 0;

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedSizeIdx, setSelectedSizeIdx] = useState(defaultSizeIndex);
  const [selectedTemp, setSelectedTemp] = useState<'Hot' | 'Iced'>(
    item.temperatures?.[0] ?? 'Hot',
  );

  useEffect(() => {
    setSelectedImageIdx(0);
    setSelectedSizeIdx(defaultSizeIndex);
    setSelectedTemp(item.temperatures?.[0] ?? 'Hot');
  }, [item.slug, defaultSizeIndex, item.temperatures]);

  useEffect(() => {
    void fetch(`/api/products/${encodeURIComponent(item.slug)}/view`, {
      method: 'POST',
      credentials: 'include',
    }).catch(() => {});
  }, [item.slug]);

  const activeImage = gallery[selectedImageIdx] ?? gallery[0];
  const activePrice = item.sizes ? item.sizes[selectedSizeIdx]?.price ?? item.price : item.price;
  const categoryLabel = item.category === 'coffee' ? 'Coffee' : 'Bakery';
  const categoryHref = `/menu?category=${encodeURIComponent(item.category)}`;
  const related = getRelatedProducts(item, 3);

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    navigateTo(href);
  };

  return (
    <div className="bg-canvas min-h-[70vh]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-8 pb-16 lg:pt-12 lg:pb-24">
        {/* Breadcrumb & Back link */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8 lg:mb-10">
          <nav aria-label="Breadcrumb" className="text-sm text-ink-subtle flex flex-wrap items-center gap-2">
            <a
              href="/"
              onClick={(e) => handleLink(e, '/')}
              className="hover:text-ink transition-colors"
            >
              Home
            </a>
            <span aria-hidden="true">/</span>
            <a
              href={categoryHref}
              onClick={(e) => handleLink(e, categoryHref)}
              className="hover:text-ink transition-colors"
            >
              {categoryLabel}
            </a>
            <span aria-hidden="true">/</span>
            <span className="text-ink font-medium" aria-current="page">
              {item.name}
            </span>
          </nav>

          <a
            href={categoryHref}
            onClick={(e) => handleLink(e, categoryHref)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-coffee hover:text-coffee-hover transition-colors w-fit whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to {categoryLabel} Menu</span>
          </a>
        </div>

        {/* Two-column Product Detail Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Column — Product Photography */}
          <div className="lg:col-span-6 space-y-4">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl bg-surface-beige border border-line shadow-[0_14px_34px_-20px_rgba(42,30,23,0.18)]">
              <MenuImage
                src={activeImage.src}
                alt={activeImage.alt}
                category={item.category}
                label={item.name}
                className="w-full h-full object-cover"
              />
            </div>

            {gallery.length > 1 && (
              <div className="grid grid-cols-4 gap-3" aria-label="Product image gallery">
                {gallery.map((photo, idx) => {
                  const active = idx === selectedImageIdx;
                  return (
                    <button
                      key={`${photo.src}-${idx}`}
                      type="button"
                      onClick={() => setSelectedImageIdx(idx)}
                      aria-label={`View image ${idx + 1} of ${item.name}`}
                      aria-pressed={active}
                      className={`aspect-[4/3] overflow-hidden rounded-lg border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee ${
                        active
                          ? 'border-coffee ring-1 ring-coffee'
                          : 'border-line opacity-75 hover:opacity-100'
                      }`}
                    >
                      <MenuImage
                        src={photo.src}
                        alt={photo.alt}
                        category={item.category}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column — Product Information */}
          <div className="lg:col-span-6 lg:pt-2">
            <p className="text-xs font-medium text-ink-subtle tracking-wide mb-2">
              {categoryLabel}
            </p>

            <h1 className="font-display text-4xl sm:text-[2.75rem] leading-[1.1] font-medium tracking-tight text-ink text-balance">
              {item.name}
            </h1>

            <p className="mt-4 text-2xl font-semibold text-coffee tabular-nums">
              {formatPrice(activePrice)}
            </p>

            <p className="mt-5 text-base text-ink-muted leading-relaxed max-w-lg">
              {item.longDescription}
            </p>

            {/* Applicable options only */}
            {(item.sizes || (item.temperatures && item.temperatures.length > 1)) && (
              <div className="mt-8 pt-7 border-t border-line space-y-6">
                {item.sizes && item.sizes.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-ink-subtle tracking-wide mb-3">
                      Size
                    </p>
                    <div
                      role="group"
                      aria-label="Available sizes"
                      className="inline-flex flex-wrap gap-2"
                    >
                      {item.sizes.map((size, idx) => {
                        const active = idx === selectedSizeIdx;
                        return (
                          <button
                            key={size.label}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setSelectedSizeIdx(idx)}
                            className={`px-4 py-2 text-sm font-medium rounded-lg border transition-colors cursor-pointer min-h-10 whitespace-nowrap ${
                              active
                                ? 'bg-coffee text-cream border-coffee'
                                : 'bg-surface text-ink border-line hover:border-coffee/50'
                            }`}
                          >
                            <span>{size.label}</span>
                            <span
                              className={`ml-2 text-xs tabular-nums ${
                                active ? 'text-cream/80' : 'text-ink-subtle'
                              }`}
                            >
                              {size.volume}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {item.temperatures && item.temperatures.length > 1 && (
                  <div>
                    <p className="text-xs font-medium text-ink-subtle tracking-wide mb-3">
                      Temperature
                    </p>
                    <div
                      role="group"
                      aria-label="Available temperatures"
                      className="inline-flex flex-wrap gap-2"
                    >
                      {item.temperatures.map((temp) => {
                        const active = temp === selectedTemp;
                        return (
                          <button
                            key={temp}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setSelectedTemp(temp)}
                            className={`px-4 py-2 text-sm font-medium rounded-lg border transition-colors cursor-pointer min-h-10 whitespace-nowrap ${
                              active
                                ? 'bg-coffee text-cream border-coffee'
                                : 'bg-surface text-ink border-line hover:border-coffee/50'
                            }`}
                          >
                            {temp}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Single-temperature label when fixed (e.g. Espresso / Cappuccino) */}
            {item.temperatures && item.temperatures.length === 1 && (
              <p className="mt-6 text-sm text-ink-subtle">
                Served {item.temperatures[0].toLowerCase()} in house or to go.
              </p>
            )}

            {item.allergens && item.allergens.length > 0 && (
              <div className="mt-7 pt-6 border-t border-line">
                <p className="text-xs font-medium text-ink-subtle mb-1">Allergens</p>
                <p className="text-sm text-ink-muted">{item.allergens.join(', ')}</p>
              </div>
            )}

            <p className="mt-6 text-xs text-ink-subtle leading-relaxed">
              Available at our counter at Alder Street. Please let our baristas know of any dietary sensitivities.
            </p>
          </div>
        </div>

        {/* Product Details Section */}
        <section
          aria-labelledby="product-details-heading"
          className="mt-16 lg:mt-20 pt-10 border-t border-line"
        >
          <h2 id="product-details-heading" className="font-display text-2xl sm:text-3xl font-medium text-ink mb-8">
            Product Details
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12 bg-surface rounded-2xl border border-line p-7 sm:p-9">
            <div>
              <h3 className="text-xs font-semibold text-coffee tracking-wide mb-3">
                Ingredients
              </h3>
              <ul className="space-y-1.5 text-sm text-ink-muted leading-relaxed">
                {item.ingredients.map((ingredient) => (
                  <li key={ingredient}>{ingredient}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-coffee tracking-wide mb-3">
                Flavor Profile
              </h3>
              <p className="text-sm text-ink leading-relaxed">
                {item.flavorProfile.join(' · ')}
              </p>
              <p className="mt-3 text-sm text-ink-muted leading-relaxed">
                Balanced to pair naturally with our morning pastry selection.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-coffee tracking-wide mb-3">
                Preparation
              </h3>
              <p className="text-sm text-ink-muted leading-relaxed">
                {item.preparation}
              </p>
            </div>
          </div>
        </section>

        {/* Customer Reviews Section */}
        <section
          aria-label="Customer reviews"
          className="mt-16 lg:mt-20 pt-10 border-t border-line"
        >
          <CustomerReviews productSlug={item.slug} productName={item.name} />
        </section>

        {/* Related Products */}
        {related.length > 0 && (
          <section
            aria-labelledby="related-products-heading"
            className="mt-16 lg:mt-20 pt-10 border-t border-line"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <h2
                  id="related-products-heading"
                  className="font-display text-2xl sm:text-3xl font-medium text-ink"
                >
                  You May Also Enjoy
                </h2>
                <p className="mt-1.5 text-sm text-ink-muted">
                  More selections from our {categoryLabel.toLowerCase()} menu.
                </p>
              </div>
              <a
                href={categoryHref}
                onClick={(e) => handleLink(e, categoryHref)}
                className="text-sm font-medium text-coffee hover:underline underline-offset-4 whitespace-nowrap"
              >
                View all {categoryLabel.toLowerCase()}
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
              {related.map((relatedItem) => (
                <MenuCard key={relatedItem.slug} item={relatedItem} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
