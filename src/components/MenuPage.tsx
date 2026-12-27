import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  getCategoryLabel,
  type DiscoveryProduct,
  type MenuProductsResponse,
  type MenuSortOption,
} from '../lib/products';
import {
  DiscoveryProductCard,
  DiscoveryProductSkeleton,
} from './DiscoveryProductCard';

const SORT_OPTIONS: Array<{ value: MenuSortOption; label: string }> = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Highest Rated' },
  { value: 'popular', label: 'Most Popular' },
];

const RATING_OPTIONS = [
  { value: 0, label: 'Any rating' },
  { value: 4, label: '4★ & up' },
  { value: 3, label: '3★ & up' },
];

function parseInitialSort(raw: string | null): MenuSortOption {
  if (
    raw === 'oldest' ||
    raw === 'price_asc' ||
    raw === 'price_desc' ||
    raw === 'rating' ||
    raw === 'popular'
  ) {
    return raw;
  }
  return 'newest';
}

export function MenuPage() {
  const initialParams = useRef(
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams(),
  ).current;

  const [searchInput, setSearchInput] = useState(() => initialParams.get('search') ?? '');
  const [searchQuery, setSearchQuery] = useState(() => (initialParams.get('search') ?? '').trim());
  const [category, setCategory] = useState(() => initialParams.get('category')?.toLowerCase() || 'all');
  const [sort, setSort] = useState<MenuSortOption>(() => parseInitialSort(initialParams.get('sort')));
  const [minPrice, setMinPrice] = useState(() => initialParams.get('minPrice') ?? '');
  const [maxPrice, setMaxPrice] = useState(() => initialParams.get('maxPrice') ?? '');
  const [minRating, setMinRating] = useState(() => {
    const n = Number(initialParams.get('minRating') ?? '0');
    return Number.isFinite(n) && n > 0 ? n : 0;
  });

  const [products, setProducts] = useState<DiscoveryProduct[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [priceBounds, setPriceBounds] = useState({ min: 0, max: 20 });
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 9,
    totalItems: 0,
    totalPages: 1,
    hasMore: false,
  });

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Debounce search typing cleanly
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Keep shareable URL query synchronized
  useEffect(() => {
    const params = new URLSearchParams();
    if (searchQuery) params.set('search', searchQuery);
    if (category !== 'all') params.set('category', category);
    if (sort !== 'newest') params.set('sort', sort);
    if (minPrice.trim()) params.set('minPrice', minPrice.trim());
    if (maxPrice.trim()) params.set('maxPrice', maxPrice.trim());
    if (minRating > 0) params.set('minRating', String(minRating));
    const query = params.toString();
    const nextUrl = query ? `/menu?${query}` : '/menu';
    window.history.replaceState(null, '', nextUrl);
  }, [searchQuery, category, sort, minPrice, maxPrice, minRating]);

  const fetchMenu = useCallback(
    async (targetPage: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        page: String(targetPage),
        pageSize: '9',
        sort,
      });
      if (searchQuery) params.set('search', searchQuery);
      if (category !== 'all') params.set('category', category);
      if (minPrice.trim()) params.set('minPrice', minPrice.trim());
      if (maxPrice.trim()) params.set('maxPrice', maxPrice.trim());
      if (minRating > 0) params.set('minRating', String(minRating));

      try {
        const res = await fetch(`/api/products?${params.toString()}`);
        const data = (await res.json().catch(() => ({}))) as Partial<MenuProductsResponse> & {
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error || 'Unable to load menu items.');
        }

        const nextItems = data.products ?? [];
        setProducts((prev) => (append ? [...prev, ...nextItems] : nextItems));
        if (data.pagination) setPagination(data.pagination);
        if (data.filters) {
          setCategories(data.filters.categories);
          setPriceBounds(data.filters.priceBounds);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load menu items.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [searchQuery, category, sort, minPrice, maxPrice, minRating],
  );

  useEffect(() => {
    void fetchMenu(1, false);
  }, [fetchMenu]);

  const hasActiveFilters =
    Boolean(searchQuery) ||
    category !== 'all' ||
    Boolean(minPrice.trim()) ||
    Boolean(maxPrice.trim()) ||
    minRating > 0 ||
    sort !== 'newest';

  const handleResetFilters = () => {
    setSearchInput('');
    setSearchQuery('');
    setCategory('all');
    setSort('newest');
    setMinPrice('');
    setMaxPrice('');
    setMinRating(0);
  };

  return (
    <section className="min-h-[80vh] bg-canvas">
      {/* Header banner */}
      <div className="border-b border-line bg-surface-beige/45">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
          <p className="text-xs font-medium text-ink-subtle tracking-wide mb-2">
            Available Today
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium tracking-tight text-ink">
            Our Menu
          </h1>
          <p className="mt-3 text-sm sm:text-base text-ink-muted leading-relaxed max-w-2xl">
            Every drink, pastry, and loaf shown below is active and in stock today. Search by
            name or tasting notes, filter by category or price, and sort your favorite way.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 lg:py-12 space-y-7">
        {/* Search, Sort & Filter controls */}
        <div className="rounded-2xl border border-line bg-surface p-4 sm:p-5 shadow-[0_10px_28px_-22px_rgba(42,30,23,0.16)] space-y-4">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            {/* Search */}
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search coffee, pastries, flavors…"
                aria-label="Search menu products"
                className="w-full h-11 pl-10 pr-9 text-sm bg-canvas border border-line rounded-lg text-ink placeholder:text-ink-subtle focus:outline-none focus:border-coffee"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setSearchQuery('');
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-subtle hover:text-ink cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Sort selector */}
            <div className="flex items-center gap-2.5">
              <select
                aria-label="Sort products"
                value={sort}
                onChange={(e) => setSort(e.target.value as MenuSortOption)}
                className="h-11 px-3.5 text-sm bg-canvas border border-line rounded-lg text-ink focus:outline-none focus:border-coffee cursor-pointer flex-1 md:flex-none md:w-48"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setFiltersOpen((prev) => !prev)}
                aria-expanded={filtersOpen}
                className={`inline-flex items-center gap-2 h-11 px-3.5 text-sm font-medium rounded-lg border transition-colors cursor-pointer md:hidden ${
                  filtersOpen
                    ? 'bg-coffee text-cream border-coffee'
                    : 'bg-canvas text-ink border-line'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                <span>Filters</span>
              </button>
            </div>
          </div>

          {/* Category buttons + Price & Rating filters */}
          <div
            className={`${
              filtersOpen ? 'flex' : 'hidden md:flex'
            } flex-col lg:flex-row lg:items-center justify-between gap-4 pt-3 border-t border-line`}
          >
            {/* Categories */}
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
              <button
                type="button"
                onClick={() => setCategory('all')}
                aria-pressed={category === 'all'}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                  category === 'all'
                    ? 'bg-coffee text-cream border-coffee'
                    : 'bg-canvas text-ink-muted border-line hover:text-ink hover:border-coffee/40'
                }`}
              >
                All
              </button>
              {categories.map((cat) => {
                const active = category === cat.toLowerCase();
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat.toLowerCase())}
                    aria-pressed={active}
                    className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-coffee text-cream border-coffee'
                        : 'bg-canvas text-ink-muted border-line hover:text-ink hover:border-coffee/40'
                    }`}
                  >
                    {getCategoryLabel(cat)}
                  </button>
                );
              })}
            </div>

            {/* Price & Rating filters */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5">
                <label htmlFor="menu-min-price" className="text-xs text-ink-subtle whitespace-nowrap">
                  Price
                </label>
                <input
                  id="menu-min-price"
                  type="number"
                  min="0"
                  step="0.5"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder={`$${priceBounds.min}`}
                  aria-label="Minimum price"
                  className="w-20 h-9 px-2.5 text-xs tabular-nums bg-canvas border border-line rounded-lg text-ink placeholder:text-ink-subtle focus:outline-none focus:border-coffee"
                />
                <span className="text-xs text-ink-subtle">–</span>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder={`$${priceBounds.max}`}
                  aria-label="Maximum price"
                  className="w-20 h-9 px-2.5 text-xs tabular-nums bg-canvas border border-line rounded-lg text-ink placeholder:text-ink-subtle focus:outline-none focus:border-coffee"
                />
              </div>

              <select
                aria-label="Filter by rating"
                value={minRating}
                onChange={(e) => setMinRating(Number(e.target.value))}
                className="h-9 px-2.5 text-xs bg-canvas border border-line rounded-lg text-ink focus:outline-none focus:border-coffee cursor-pointer"
              >
                {RATING_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1 h-9 px-2.5 text-xs font-medium text-coffee hover:underline underline-offset-4 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Result count */}
        <div className="flex items-center justify-between text-xs sm:text-sm text-ink-subtle">
          <p className="tabular-nums">
            {loading
              ? 'Loading menu…'
              : `${pagination.totalItems} ${pagination.totalItems === 1 ? 'item' : 'items'} available`}
          </p>
        </div>

        {/* Grid / Loading / Error / Empty states */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((slot) => (
              <DiscoveryProductSkeleton key={slot} />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-line bg-surface p-10 text-center space-y-3">
            <p className="text-sm text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => void fetchMenu(1, false)}
              className="text-sm font-medium text-coffee underline underline-offset-4 cursor-pointer"
            >
              Try again
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-line bg-surface p-12 text-center space-y-3">
            <p className="font-display text-2xl text-ink">No matching menu items</p>
            <p className="text-sm text-ink-muted max-w-md mx-auto">
              No active, in-stock products match your current search and filters.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-cream bg-coffee hover:bg-coffee-hover rounded-lg cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Clear Filters</span>
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product) => (
                <DiscoveryProductCard
                  key={product.id}
                  product={product}
                  badge={
                    sort === 'popular'
                      ? 'popular'
                      : product.isFeatured
                        ? 'featured'
                        : product.isNew
                          ? 'new'
                          : 'none'
                  }
                />
              ))}
            </div>

            {/* Load More pagination */}
            {pagination.hasMore && (
              <div className="pt-4 flex flex-col items-center gap-2">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => void fetchMenu(pagination.page + 1, true)}
                  className="inline-flex items-center justify-center h-11 px-7 text-sm font-medium text-ink bg-surface border border-line hover:border-coffee/40 hover:bg-surface-beige rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                >
                  {loadingMore ? 'Loading more…' : 'Load More Products'}
                </button>
                <p className="text-xs text-ink-subtle tabular-nums">
                  Showing {products.length} of {pagination.totalItems} items
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
