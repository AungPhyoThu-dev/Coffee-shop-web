import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatPrice } from '../../data/menu';
import { navigateTo } from '../../lib/navigation';
import {
  CATEGORY_OPTIONS,
  getCategoryLabel,
  getProductPrimaryImage,
  getStatusMeta,
  type AdminProduct,
  type AdminProductsListResponse,
  type ProductStatus,
} from '../../lib/products';
import { MenuImage } from '../MenuImage';

type StatusFilter = 'ALL' | 'PUBLISHED' | 'DRAFT' | 'INACTIVE' | 'LOW_STOCK';

export function AdminProductsPage() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [counts, setCounts] = useState({
    all: 0,
    published: 0,
    draft: 0,
    inactive: 0,
    lowStock: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 8,
    totalItems: 0,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [togglingFlagId, setTogglingFlagId] = useState<string | null>(null);

  // Debounce search input cleanly
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setLoadError(null);

    const params = new URLSearchParams({
      page: String(page),
      pageSize: '8',
    });
    if (searchQuery) params.set('search', searchQuery);
    if (categoryFilter !== 'all') params.set('category', categoryFilter);
    if (statusFilter !== 'ALL') params.set('status', statusFilter);

    try {
      const res = await fetch(`/api/admin/products?${params.toString()}`, {
        credentials: 'include',
        headers: { Accept: 'application/json' },
      });
      const data = (await res.json().catch(() => ({}))) as Partial<AdminProductsListResponse> & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Could not load products.');
      }

      setProducts(data.products ?? []);
      if (data.counts) setCounts(data.counts);
      if (data.pagination) setPagination(data.pagination);
      setSelectedIds(new Set());
      setConfirmBulkDelete(false);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load products.');
    } finally {
      setLoading(false);
    }
  }, [page, searchQuery, categoryFilter, statusFilter]);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  const allOnPageSelected =
    products.length > 0 && products.every((p) => selectedIds.has(p.id));

  const toggleSelectAll = () => {
    if (allOnPageSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(products.map((p) => p.id)));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDeleteOne = async (id: string) => {
    if (busyAction) return;
    setBusyAction(true);
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not delete product.');
      setConfirmDeleteId(null);
      toast.success('Product deleted.');
      await fetchProducts();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete product.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleBulkStatus = async (status: ProductStatus) => {
    if (selectedIds.size === 0 || busyAction) return;
    setBusyAction(true);
    try {
      const res = await fetch('/api/admin/products/bulk-status', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: Array.from(selectedIds), status }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        updatedCount?: number;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Bulk status update failed.');
      toast.success(
        `Updated ${data.updatedCount ?? selectedIds.size} product(s) to ${status.toLowerCase()}.`,
      );
      await fetchProducts();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Bulk status update failed.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0 || busyAction) return;
    setBusyAction(true);
    try {
      const res = await fetch('/api/admin/products/bulk-delete', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: Array.from(selectedIds) }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        deletedCount?: number;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Bulk delete failed.');
      toast.success(`Deleted ${data.deletedCount ?? selectedIds.size} product(s).`);
      await fetchProducts();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Bulk delete failed.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleToggleFlag = async (
    product: AdminProduct,
    patch: { isFeatured?: boolean; isActive?: boolean },
  ) => {
    if (togglingFlagId === product.id) return;
    const prevSnapshot = products;
    setTogglingFlagId(product.id);

    // Optimistic update
    setProducts((current) =>
      current.map((item) => {
        if (item.id !== product.id) return item;
        const nextActive = patch.isActive ?? item.isActive;
        const nextStatus =
          patch.isActive === true && item.status === 'INACTIVE'
            ? 'PUBLISHED'
            : item.status;
        return {
          ...item,
          ...(patch.isFeatured !== undefined ? { isFeatured: patch.isFeatured } : {}),
          isActive: nextActive,
          status: nextStatus,
        };
      }),
    );

    try {
      const res = await fetch(
        `/api/admin/products/${encodeURIComponent(product.id)}/flags`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        },
      );
      const data = (await res.json().catch(() => ({}))) as {
        product?: AdminProduct;
        error?: string;
      };
      if (!res.ok || !data.product) {
        throw new Error(data.error || 'Could not update product.');
      }

      setProducts((current) =>
        current.map((item) => (item.id === product.id ? data.product! : item)),
      );
      if (patch.isFeatured !== undefined) {
        toast.success(
          patch.isFeatured
            ? `${product.name} added to Featured.`
            : `${product.name} removed from Featured.`,
        );
      } else if (patch.isActive !== undefined) {
        toast.success(
          patch.isActive
            ? `${product.name} is now active.`
            : `${product.name} deactivated.`,
        );
        void fetchProducts();
      }
    } catch (err) {
      setProducts(prevSnapshot);
      toast.error(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setTogglingFlagId(null);
    }
  };

  const statusTabs: Array<{ key: StatusFilter; label: string; count: number }> = [
    { key: 'ALL', label: 'All', count: counts.all },
    { key: 'PUBLISHED', label: 'Published', count: counts.published },
    { key: 'DRAFT', label: 'Draft', count: counts.draft },
    { key: 'INACTIVE', label: 'Inactive', count: counts.inactive },
    { key: 'LOW_STOCK', label: 'Low Stock', count: counts.lowStock },
  ];

  return (
    <section className="min-h-[80vh] bg-canvas py-8 sm:py-12 px-5 sm:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Page header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-ink-subtle tracking-wide mb-1.5">
              Admin Console
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">
              Product Management
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Manage your coffee, bakery, tea, and seasonal inventory in one place.
            </p>
          </div>

          <a
            href="/admin/products/new"
            onClick={(e) => {
              e.preventDefault();
              navigateTo('/admin/products/new');
            }}
            className="inline-flex items-center justify-center gap-2 h-10 px-5 text-sm font-medium text-cream bg-coffee hover:bg-coffee-hover rounded-lg transition-colors whitespace-nowrap w-fit"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Product</span>
          </a>
        </div>

        {/* Summary KPI cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            { label: 'Total Products', value: counts.all, accent: 'text-ink' },
            { label: 'Published', value: counts.published, accent: 'text-emerald-700' },
            { label: 'Drafts', value: counts.draft, accent: 'text-amber-700' },
            { label: 'Low Stock', value: counts.lowStock, accent: 'text-coffee' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-line bg-surface p-4 sm:p-5 shadow-[0_6px_18px_-14px_rgba(42,30,23,0.16)]"
            >
              <p className="text-xs text-ink-subtle">{stat.label}</p>
              <p className={`mt-1.5 font-display text-2xl sm:text-3xl font-medium tabular-nums ${stat.accent}`}>
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Main table card */}
        <div className="rounded-2xl border border-line bg-surface shadow-[0_12px_30px_-22px_rgba(42,30,23,0.18)] overflow-hidden">
          {/* Status filter tabs */}
          <div className="px-4 sm:px-6 pt-4 border-b border-line flex items-center gap-1 overflow-x-auto">
            {statusTabs.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.key);
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'border-coffee text-coffee'
                      : 'border-transparent text-ink-muted hover:text-ink'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[11px] tabular-nums ${
                      active
                        ? 'bg-surface-beige text-coffee'
                        : 'bg-canvas text-ink-subtle'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Category filter toolbar */}
          <div className="p-4 sm:p-5 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by product name or SKU…"
                className="w-full h-10 pl-10 pr-3.5 text-sm bg-canvas border border-line rounded-lg text-ink placeholder:text-ink-subtle focus:outline-none focus:border-coffee"
              />
            </div>

            <div className="flex items-center gap-2.5">
              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                className="h-10 px-3.5 text-sm bg-canvas border border-line rounded-lg text-ink focus:outline-none focus:border-coffee cursor-pointer"
              >
                <option value="all">All Categories</option>
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Bulk action bar */}
          {selectedIds.size > 0 && (
            <div className="px-4 sm:px-5 py-3 bg-surface-beige/70 border-b border-line flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-medium text-ink">
                {selectedIds.size} {selectedIds.size === 1 ? 'product' : 'products'} selected
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => void handleBulkStatus('PUBLISHED')}
                  className="px-2.5 py-1.5 text-xs font-medium text-emerald-800 bg-surface border border-emerald-200 rounded-md hover:bg-emerald-50 cursor-pointer disabled:opacity-50"
                >
                  Publish
                </button>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => void handleBulkStatus('DRAFT')}
                  className="px-2.5 py-1.5 text-xs font-medium text-amber-800 bg-surface border border-amber-200 rounded-md hover:bg-amber-50 cursor-pointer disabled:opacity-50"
                >
                  Set Draft
                </button>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => void handleBulkStatus('INACTIVE')}
                  className="px-2.5 py-1.5 text-xs font-medium text-stone-700 bg-surface border border-stone-200 rounded-md hover:bg-stone-100 cursor-pointer disabled:opacity-50"
                >
                  Set Inactive
                </button>
                {confirmBulkDelete ? (
                  <>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => void handleBulkDelete()}
                      className="px-2.5 py-1.5 text-xs font-medium text-white bg-red-700 rounded-md hover:bg-red-800 cursor-pointer disabled:opacity-50"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => setConfirmBulkDelete(false)}
                      className="px-2 py-1.5 text-xs text-ink-muted hover:text-ink cursor-pointer"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => setConfirmBulkDelete(true)}
                    className="px-2.5 py-1.5 text-xs font-medium text-red-700 bg-surface border border-red-200 rounded-md hover:bg-red-50 cursor-pointer disabled:opacity-50"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Table / Loading / Empty states */}
          {loading ? (
            <div className="p-8 space-y-3">
              {[1, 2, 3, 4].map((row) => (
                <div key={row} className="h-14 rounded-lg bg-surface-beige/60 animate-pulse" />
              ))}
            </div>
          ) : loadError ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm text-red-700">{loadError}</p>
              <button
                type="button"
                onClick={() => void fetchProducts()}
                className="text-sm font-medium text-coffee underline underline-offset-4 cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : products.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <p className="font-display text-xl text-ink">No matching products</p>
              <p className="text-sm text-ink-muted">
                Try adjusting your search or filters, or add a new menu item.
              </p>
              <a
                href="/admin/products/new"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo('/admin/products/new');
                }}
                className="inline-flex items-center gap-1.5 mt-2 px-4 py-2 text-sm font-medium text-cream bg-coffee hover:bg-coffee-hover rounded-lg"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add Product</span>
              </a>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-line bg-canvas/70 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                      <th className="py-3 pl-5 pr-2 w-10">
                        <input
                          type="checkbox"
                          checked={allOnPageSelected}
                          onChange={toggleSelectAll}
                          aria-label="Select all products on page"
                          className="w-4 h-4 rounded border-line accent-coffee cursor-pointer"
                        />
                      </th>
                      <th className="py-3 px-3">Product</th>
                      <th className="py-3 px-3">SKU</th>
                      <th className="py-3 px-3">Category</th>
                      <th className="py-3 px-3">Price</th>
                      <th className="py-3 px-3">Stock</th>
                      <th className="py-3 px-3">Popularity</th>
                      <th className="py-3 px-3">Featured</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 pl-3 pr-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {products.map((product) => {
                      const img = getProductPrimaryImage(product);
                      const statusMeta = getStatusMeta(product.status);
                      const hasDiscount =
                        product.discountPrice !== null &&
                        product.discountPrice < product.originalPrice;
                      const isConfirming = confirmDeleteId === product.id;

                      return (
                        <tr
                          key={product.id}
                          className={`transition-colors hover:bg-canvas/70 ${
                            selectedIds.has(product.id) ? 'bg-surface-beige/40' : ''
                          }`}
                        >
                          <td className="py-3.5 pl-5 pr-2">
                            <input
                              type="checkbox"
                              checked={selectedIds.has(product.id)}
                              onChange={() => toggleSelectOne(product.id)}
                              aria-label={`Select ${product.name}`}
                              className="w-4 h-4 rounded border-line accent-coffee cursor-pointer"
                            />
                          </td>

                          <td className="py-3.5 px-3">
                            <div className="flex items-center gap-3 min-w-[200px]">
                              <div className="w-11 h-11 rounded-lg overflow-hidden border border-line bg-surface-beige shrink-0">
                                <MenuImage
                                  src={img}
                                  alt={product.name}
                                  category={product.category === 'bakery' ? 'bakery' : 'coffee'}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-ink truncate">
                                  {product.name}
                                </p>
                                {!product.isActive && (
                                  <p className="text-[10px] font-medium text-stone-500 mt-0.5">
                                    Hidden from storefront
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-3 text-xs font-mono text-ink-muted whitespace-nowrap">
                            {product.sku}
                          </td>

                          <td className="py-3.5 px-3 text-sm text-ink-muted whitespace-nowrap">
                            {getCategoryLabel(product.category)}
                          </td>

                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <div className="flex flex-col">
                              <span className="text-sm font-semibold text-ink tabular-nums">
                                {formatPrice(
                                  hasDiscount ? product.discountPrice! : product.originalPrice,
                                )}
                              </span>
                              {hasDiscount && (
                                <span className="text-[11px] text-ink-subtle tabular-nums">
                                  <span className="line-through mr-1">
                                    {formatPrice(product.originalPrice)}
                                  </span>
                                  <span className="text-emerald-700 font-medium">
                                    -{product.discountPercent}%
                                  </span>
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 text-sm tabular-nums ${
                                product.stock === 0
                                  ? 'text-red-700 font-semibold'
                                  : product.isLowStock
                                    ? 'text-amber-700 font-medium'
                                    : 'text-ink'
                              }`}
                            >
                              {product.isLowStock && (
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              )}
                              <span>{product.stock}</span>
                            </span>
                          </td>

                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <div className="flex flex-col">
                              <span className="inline-flex items-center gap-1 text-sm font-medium text-ink tabular-nums">
                                <TrendingUp className="w-3.5 h-3.5 text-coffee shrink-0" aria-hidden="true" />
                                {(product.popularityScore ?? 0).toFixed(1)}
                              </span>
                              <span className="text-[10px] text-ink-subtle tabular-nums">
                                {product.viewCount ?? 0}v · {product.reviewCount ?? 0}r · {product.reviewLikes ?? 0}l
                              </span>
                            </div>
                          </td>

                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <button
                              type="button"
                              disabled={togglingFlagId === product.id}
                              onClick={() =>
                                void handleToggleFlag(product, {
                                  isFeatured: !product.isFeatured,
                                })
                              }
                              aria-pressed={product.isFeatured}
                              title={
                                product.isFeatured
                                  ? 'Remove from Featured'
                                  : 'Mark as Featured'
                              }
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                                product.isFeatured
                                  ? 'bg-surface-beige text-coffee border-coffee/40'
                                  : 'bg-canvas text-ink-subtle border-line hover:border-coffee/40 hover:text-ink'
                              }`}
                            >
                              <Sparkles className="w-3 h-3" aria-hidden="true" />
                              <span>{product.isFeatured ? 'Featured' : 'Feature'}</span>
                            </button>
                          </td>

                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <button
                              type="button"
                              disabled={togglingFlagId === product.id}
                              onClick={() =>
                                void handleToggleFlag(product, {
                                  isActive: !product.isActive,
                                })
                              }
                              title={
                                product.isActive
                                  ? 'Click to deactivate'
                                  : 'Click to activate'
                              }
                              className={`inline-flex px-2.5 py-0.5 rounded-md border text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                                product.isActive
                                  ? statusMeta.badgeClass
                                  : 'bg-stone-100 text-stone-600 border-stone-200'
                              }`}
                            >
                              {product.isActive ? statusMeta.label : 'Inactive'}
                            </button>
                          </td>

                          <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                            {isConfirming ? (
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={busyAction}
                                  onClick={() => void handleDeleteOne(product.id)}
                                  className="text-xs font-medium text-red-700 hover:underline underline-offset-4 cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  disabled={busyAction}
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="text-xs text-ink-subtle hover:text-ink cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => navigateTo(`/menu/${encodeURIComponent(product.slug)}`)}
                                  aria-label={`View ${product.name}`}
                                  title="View product"
                                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-ink-muted hover:text-coffee hover:bg-surface-beige transition-colors cursor-pointer"
                                >
                                  <Eye className="w-4 h-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    navigateTo(`/admin/products/${encodeURIComponent(product.id)}/edit`)
                                  }
                                  aria-label={`Edit ${product.name}`}
                                  title="Edit product"
                                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-ink-muted hover:text-coffee hover:bg-surface-beige transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-4 h-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(product.id)}
                                  aria-label={`Delete ${product.name}`}
                                  title="Delete product"
                                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-ink-muted hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile card list */}
              <div className="md:hidden divide-y divide-line">
                {products.map((product) => {
                  const img = getProductPrimaryImage(product);
                  const statusMeta = getStatusMeta(product.status);
                  const hasDiscount =
                    product.discountPrice !== null &&
                    product.discountPrice < product.originalPrice;

                  return (
                    <div key={product.id} className="p-4 space-y-3">
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(product.id)}
                          onChange={() => toggleSelectOne(product.id)}
                          aria-label={`Select ${product.name}`}
                          className="mt-1 w-4 h-4 rounded border-line accent-coffee cursor-pointer"
                        />
                        <div className="w-12 h-12 rounded-lg overflow-hidden border border-line bg-surface-beige shrink-0">
                          <MenuImage
                            src={img}
                            alt={product.name}
                            category={product.category === 'bakery' ? 'bakery' : 'coffee'}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium text-ink truncate">
                              {product.name}
                            </p>
                            <span
                              className={`shrink-0 px-2 py-0.5 rounded-md border text-[11px] font-medium ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                          </div>
                          <p className="text-xs text-ink-subtle font-mono mt-0.5">
                            {product.sku} · {getCategoryLabel(product.category)}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs tabular-nums">
                            <span className="font-semibold text-ink">
                              {formatPrice(hasDiscount ? product.discountPrice! : product.originalPrice)}
                            </span>
                            {hasDiscount && (
                              <span className="text-emerald-700 font-medium">
                                -{product.discountPercent}%
                              </span>
                            )}
                            <span className={product.isLowStock ? 'text-amber-700 font-medium' : 'text-ink-muted'}>
                              Stock: {product.stock}
                            </span>
                            <span className="text-ink-subtle">
                              Score: {(product.popularityScore ?? 0).toFixed(1)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pl-7">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={togglingFlagId === product.id}
                            onClick={() =>
                              void handleToggleFlag(product, {
                                isFeatured: !product.isFeatured,
                              })
                            }
                            className={`px-2.5 py-1.5 text-xs font-medium rounded-md border cursor-pointer ${
                              product.isFeatured
                                ? 'bg-surface-beige text-coffee border-coffee/40'
                                : 'bg-canvas text-ink-muted border-line'
                            }`}
                          >
                            {product.isFeatured ? 'Featured' : 'Feature'}
                          </button>
                          <button
                            type="button"
                            disabled={togglingFlagId === product.id}
                            onClick={() =>
                              void handleToggleFlag(product, {
                                isActive: !product.isActive,
                              })
                            }
                            className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-line bg-canvas text-ink-muted cursor-pointer"
                          >
                            {product.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => navigateTo(`/menu/${encodeURIComponent(product.slug)}`)}
                          className="px-3 py-1.5 text-xs font-medium text-ink bg-canvas border border-line rounded-md cursor-pointer"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            navigateTo(`/admin/products/${encodeURIComponent(product.id)}/edit`)
                          }
                          className="px-3 py-1.5 text-xs font-medium text-coffee bg-canvas border border-line rounded-md cursor-pointer"
                        >
                          Edit
                        </button>
                        {confirmDeleteId === product.id ? (
                          <button
                            type="button"
                            onClick={() => void handleDeleteOne(product.id)}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-red-700 rounded-md cursor-pointer"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(product.id)}
                            className="px-3 py-1.5 text-xs font-medium text-red-700 bg-canvas border border-red-200 rounded-md cursor-pointer"
                          >
                            Delete
                          </button>
                        )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination bar */}
              <div className="px-4 sm:px-6 py-3.5 border-t border-line bg-canvas/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-ink-subtle tabular-nums">
                  Showing{' '}
                  <span className="font-medium text-ink">
                    {(pagination.page - 1) * pagination.pageSize + 1}
                  </span>
                  –
                  <span className="font-medium text-ink">
                    {Math.min(pagination.page * pagination.pageSize, pagination.totalItems)}
                  </span>{' '}
                  of <span className="font-medium text-ink">{pagination.totalItems}</span> products
                </p>

                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 h-9 px-3 text-xs font-medium text-ink bg-surface border border-line rounded-lg hover:bg-surface-beige disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Prev</span>
                  </button>
                  <span className="text-xs text-ink-muted tabular-nums px-1">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                    className="inline-flex items-center gap-1 h-9 px-3 text-xs font-medium text-ink bg-surface border border-line rounded-lg hover:bg-surface-beige disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
