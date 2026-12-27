import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { navigateTo } from '../lib/navigation';
import type { DiscoveryProduct, HomepageDiscoveryResponse } from '../lib/products';
import {
  DiscoveryProductCard,
  DiscoveryProductSkeleton,
  type DiscoveryBadgeVariant,
} from './DiscoveryProductCard';

interface ShelfProps {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  products: DiscoveryProduct[];
  badge: DiscoveryBadgeVariant;
  seeAllHref: string;
  seeAllLabel: string;
  loading: boolean;
  tinted?: boolean;
  emptyMessage: string;
}

function DiscoveryShelf({
  id,
  eyebrow,
  title,
  description,
  products,
  badge,
  seeAllHref,
  seeAllLabel,
  loading,
  tinted = false,
  emptyMessage,
}: ShelfProps) {
  return (
    <section
      id={id}
      className={`border-t border-line scroll-mt-16 ${tinted ? 'bg-surface-beige/55' : ''}`}
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9 lg:mb-10">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-ink-subtle tracking-wide mb-2">
              {eyebrow}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">
              {title}
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-ink-muted leading-relaxed">
              {description}
            </p>
          </div>

          <a
            href={seeAllHref}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              navigateTo(seeAllHref);
            }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-coffee hover:text-coffee-hover hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            <span>{seeAllLabel}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
            {[1, 2, 3, 4].map((slot) => (
              <DiscoveryProductSkeleton key={slot} />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-line bg-surface p-10 text-center">
            <p className="text-sm text-ink-muted">{emptyMessage}</p>
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-2 -mx-5 px-5 snap-x snap-mandatory sm:mx-0 sm:px-0 sm:pb-0 sm:overflow-visible sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-5 lg:gap-6">
            {products.map((product) => (
              <div
                key={product.id}
                className="w-[78vw] max-w-[300px] shrink-0 snap-start sm:w-auto sm:max-w-none"
              >
                <DiscoveryProductCard product={product} badge={badge} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function HomepageProductSections() {
  const [data, setData] = useState<HomepageDiscoveryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);

    fetch('/api/products/discovery?limit=4')
      .then(async (res) => {
        if (!res.ok) throw new Error('Unable to load menu highlights.');
        return (await res.json()) as HomepageDiscoveryResponse;
      })
      .then((payload) => {
        if (active) setData(payload);
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (failed && !loading) {
    return (
      <section className="border-t border-line py-14 px-5 sm:px-8">
        <div className="max-w-6xl mx-auto rounded-2xl border border-line bg-surface p-8 text-center">
          <p className="font-display text-xl text-ink">Menu highlights are taking a moment</p>
          <p className="mt-1.5 text-sm text-ink-muted">
            You can browse our full available menu anytime.
          </p>
          <button
            type="button"
            onClick={() => navigateTo('/menu')}
            className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-cream bg-coffee hover:bg-coffee-hover rounded-lg cursor-pointer"
          >
            <span>Explore Menu</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    );
  }

  return (
    <>
      {/* 1. Most Popular Products — strictly automatic from real DB activity */}
      <DiscoveryShelf
        id="popular"
        eyebrow="Guest Activity"
        title="Most Popular"
        description="Ranked automatically from real guest views, reviews, ratings, and review likes."
        products={data?.mostPopular ?? []}
        badge="popular"
        seeAllHref="/menu?sort=popular"
        seeAllLabel="See All Popular"
        loading={loading}
        emptyMessage="Popular products will appear here as guests explore and review the menu."
      />

      {/* 2. Featured Products — strictly admin-selected */}
      <DiscoveryShelf
        id="featured"
        eyebrow="House Selection"
        title="Featured Products"
        description="Hand-picked seasonal pours and fresh morning bakes selected by our roasters and bakers."
        products={data?.featured ?? []}
        badge="featured"
        seeAllHref="/menu"
        seeAllLabel="Browse Full Menu"
        loading={loading}
        tinted
        emptyMessage="Our team is updating featured picks. Explore the full menu to see everything pouring today."
      />

      {/* 3. New Arrivals — strictly createdAt descending */}
      <DiscoveryShelf
        id="new-arrivals"
        eyebrow="Fresh on the Bar"
        title="New Arrivals"
        description="Our most recently added drinks, loaves, and pastries available in store today."
        products={data?.newArrivals ?? []}
        badge="new"
        seeAllHref="/menu?sort=newest"
        seeAllLabel="See All"
        loading={loading}
        emptyMessage="New items will appear here as soon as they are added to the menu."
      />
    </>
  );
}
