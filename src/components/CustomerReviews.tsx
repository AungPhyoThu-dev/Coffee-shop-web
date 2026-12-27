import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Star, ThumbsUp, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../contexts/AuthContext';
import { navigateTo } from '../lib/navigation';
import { UserAvatar } from './UserAvatar';

export interface CustomerReview {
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

interface ReviewsApiResponse {
  reviews: CustomerReview[];
  summary: {
    totalCount: number;
    averageRating: number;
  };
}

interface LikeApiResponse {
  reviewId?: string;
  likeCount?: number;
  likedByMe?: boolean;
  error?: string;
}

interface CustomerReviewsProps {
  productSlug?: string;
  productName?: string;
  limit?: number;
  heading?: string;
  subtitle?: string;
  showProductBadge?: boolean;
  showComposer?: boolean;
}

function formatReviewDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function StarRow({ rating }: { rating: number }) {
  return (
    <div
      className="inline-flex items-center gap-0.5 text-coffee shrink-0"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          className={`w-3 h-3 ${
            value <= rating ? 'fill-coffee text-coffee' : 'text-line'
          }`}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

export function CustomerReviews({
  productSlug,
  productName,
  limit,
  heading = 'Customer Reviews',
  subtitle,
  showProductBadge = false,
  showComposer = Boolean(productSlug),
}: CustomerReviewsProps) {
  const { user, authReady, isAuthenticated } = useAuth();

  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [summary, setSummary] = useState({ totalCount: 0, averageRating: 0 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Write review form state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Like / delete pending tracking (ref prevents same-tick double clicks)
  const [pendingLikes, setPendingLikes] = useState<Set<string>>(() => new Set());
  const pendingLikesRef = useRef<Set<string>>(new Set());
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const params = new URLSearchParams();
    if (productSlug) params.set('productSlug', productSlug);
    if (typeof limit === 'number') params.set('limit', String(limit));
    const query = params.toString() ? `?${params.toString()}` : '';

    try {
      const res = await fetch(`/api/reviews${query}`, {
        credentials: 'include',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || 'Unable to load customer reviews.');
      }
      const data = (await res.json()) as ReviewsApiResponse;
      setReviews(data.reviews ?? []);
      setSummary(data.summary ?? { totalCount: 0, averageRating: 0 });
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load customer reviews.',
      );
    } finally {
      setLoading(false);
    }
  }, [productSlug, limit]);

  useEffect(() => {
    if (!authReady) return;
    void loadReviews();
  }, [authReady, user?.id, loadReviews]);

  const handleToggleLike = async (review: CustomerReview) => {
    if (!isAuthenticated) {
      toast.error('Please login first.', { id: 'review-like-login' });
      return;
    }

    if (review.isOwner) {
      toast.error('You cannot like your own review.', { id: 'review-self-like' });
      return;
    }

    if (pendingLikesRef.current.has(review.id)) return;

    const prevLiked = review.likedByMe;
    const prevCount = review.likeCount;
    const nextLiked = !prevLiked;
    const nextCount = Math.max(0, prevCount + (nextLiked ? 1 : -1));

    // Mark in-flight and apply optimistic UI update immediately
    pendingLikesRef.current.add(review.id);
    setPendingLikes((prev) => new Set(prev).add(review.id));
    setReviews((prev) =>
      prev.map((item) =>
        item.id === review.id
          ? { ...item, likedByMe: nextLiked, likeCount: nextCount }
          : item,
      ),
    );

    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(review.id)}/like`, {
        method: nextLiked ? 'POST' : 'DELETE',
        credentials: 'include',
        headers: { Accept: 'application/json' },
      });

      const data = (await res.json().catch(() => ({}))) as LikeApiResponse;

      if (res.status === 401) {
        setReviews((prev) =>
          prev.map((item) =>
            item.id === review.id
              ? { ...item, likedByMe: prevLiked, likeCount: prevCount }
              : item,
          ),
        );
        toast.error('Please login first.', { id: 'review-like-login' });
        return;
      }

      if (res.status === 409 && typeof data.likeCount === 'number') {
        // Reconcile state cleanly on concurrent duplicate like
        setReviews((prev) =>
          prev.map((item) =>
            item.id === review.id
              ? {
                  ...item,
                  likedByMe: Boolean(data.likedByMe),
                  likeCount: data.likeCount ?? item.likeCount,
                }
              : item,
          ),
        );
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || 'Could not update like. Please try again.');
      }

      setReviews((prev) =>
        prev.map((item) =>
          item.id === review.id
            ? {
                ...item,
                likedByMe:
                  typeof data.likedByMe === 'boolean' ? data.likedByMe : nextLiked,
                likeCount:
                  typeof data.likeCount === 'number' ? data.likeCount : nextCount,
              }
            : item,
        ),
      );
    } catch (err) {
      // Roll back optimistic state cleanly
      setReviews((prev) =>
        prev.map((item) =>
          item.id === review.id
            ? { ...item, likedByMe: prevLiked, likeCount: prevCount }
            : item,
        ),
      );
      toast.error(
        err instanceof Error ? err.message : 'Could not update like. Please try again.',
      );
    } finally {
      pendingLikesRef.current.delete(review.id);
      setPendingLikes((prev) => {
        const next = new Set(prev);
        next.delete(review.id);
        return next;
      });
    }
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!productSlug || submitting) return;

    if (!isAuthenticated) {
      toast.error('Please login first.', { id: 'review-submit-login' });
      return;
    }

    const trimmedComment = comment.trim();
    if (trimmedComment.length < 3) {
      toast.error('Please write at least 3 characters for your review.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productSlug,
          rating,
          comment: trimmedComment,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        review?: CustomerReview;
        error?: string;
      };
      if (!res.ok || !data.review) {
        throw new Error(data.error || 'Unable to post your review.');
      }

      setComment('');
      setRating(5);
      toast.success('Thank you for sharing your review.');
      await loadReviews();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to post your review.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (deletingId) return;
    setDeletingId(reviewId);
    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(reviewId)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Unable to delete review.');
      }
      setConfirmDeleteId(null);
      toast.success('Review removed.');
      await loadReviews();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete review.');
    } finally {
      setDeletingId(null);
    }
  };

  const defaultSubtitle = productName
    ? `Notes and ratings shared by guests who tried our ${productName}.`
    : 'Recent notes from guests visiting Alder Café & Bakery.';

  return (
    <div className="w-full">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-medium text-ink">
            {heading}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {subtitle ?? defaultSubtitle}
          </p>
        </div>

        {summary.totalCount > 0 && (
          <div className="inline-flex items-center gap-2 text-sm text-ink shrink-0">
            <span className="font-display text-xl font-medium text-ink tabular-nums">
              {summary.averageRating.toFixed(1)}
            </span>
            <div className="flex flex-col">
              <StarRow rating={Math.round(summary.averageRating)} />
              <span className="text-[11px] text-ink-subtle tabular-nums">
                {summary.totalCount} {summary.totalCount === 1 ? 'review' : 'reviews'}
              </span>
            </div>
          </div>
        )}
      </div>

      {showComposer && productSlug && (
        <div className="mb-8 rounded-2xl border border-line bg-surface p-6 sm:p-7">
          {isAuthenticated ? (
            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-medium text-ink">
                  Leave a review for {productName ?? 'this item'}
                </p>
                <div
                  role="group"
                  aria-label="Select rating"
                  className="inline-flex items-center gap-1"
                >
                  {[1, 2, 3, 4, 5].map((value) => {
                    const active = value <= rating;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setRating(value)}
                        aria-label={`Rate ${value} out of 5 stars`}
                        aria-pressed={rating === value}
                        className="p-1 rounded cursor-pointer transition-transform duration-150 hover:scale-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee"
                      >
                        <Star
                          className={`w-5 h-5 transition-colors ${
                            active
                              ? 'fill-coffee text-coffee'
                              : 'text-line hover:text-coffee/60'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor={`review-comment-${productSlug}`} className="sr-only">
                  Your review
                </label>
                <textarea
                  id={`review-comment-${productSlug}`}
                  rows={3}
                  maxLength={800}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share what you enjoyed about the flavor, texture, or pairing..."
                  className="w-full px-3.5 py-2.5 text-sm bg-canvas border border-line rounded-lg text-ink placeholder:text-ink-subtle focus:outline-none focus:border-coffee resize-y"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-xs text-ink-subtle tabular-nums">
                  {comment.length}/800
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 text-sm font-medium text-cream bg-coffee hover:bg-coffee-hover rounded-lg transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee"
                >
                  {submitting ? 'Posting…' : 'Post Review'}
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm text-ink-muted">
                Sign in to share a review or mark helpful guest notes.
              </p>
              <a
                href={`/auth/login?next=${encodeURIComponent(`/menu/${productSlug}`)}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo(
                    `/auth/login?next=${encodeURIComponent(`/menu/${productSlug}`)}`,
                  );
                }}
                className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-cream bg-coffee hover:bg-coffee-hover rounded-lg transition-colors whitespace-nowrap w-fit"
              >
                Login to Review
              </a>
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="rounded-xl border border-line bg-surface p-4 animate-pulse space-y-2.5"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-surface-beige" />
                <div className="space-y-1">
                  <div className="h-3 w-24 rounded bg-surface-beige" />
                  <div className="h-2.5 w-16 rounded bg-surface-beige" />
                </div>
              </div>
              <div className="h-3 w-full rounded bg-surface-beige" />
              <div className="h-3 w-3/4 rounded bg-surface-beige" />
            </div>
          ))}
        </div>
      ) : loadError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-center justify-between gap-4">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => void loadReviews()}
            className="text-sm font-medium underline underline-offset-4 cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      ) : reviews.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface p-6 text-center">
          <p className="text-sm text-ink-muted">
            No reviews yet. Be the first guest to share your thoughts.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {reviews.map((review) => {
            const isPending = pendingLikes.has(review.id);
            const isConfirmingDelete = confirmDeleteId === review.id;
            const isDeleting = deletingId === review.id;

            return (
              <article
                key={review.id}
                className="flex flex-col justify-between rounded-xl border border-line bg-surface p-4 transition-all duration-200 hover:border-coffee/30 hover:shadow-[0_10px_24px_-18px_rgba(42,30,23,0.2)]"
              >
                <div>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <UserAvatar
                      name={review.user.name}
                      photoURL={review.user.image ?? undefined}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink truncate">
                        {review.user.name}
                      </p>
                      <p className="text-[11px] text-ink-subtle truncate">
                        {formatReviewDate(review.createdAt)}
                        {showProductBadge && (
                          <>
                            <span className="mx-1" aria-hidden="true">·</span>
                            <a
                              href={`/menu/${encodeURIComponent(review.productSlug)}`}
                              onClick={(e) => {
                                e.preventDefault();
                                navigateTo(`/menu/${encodeURIComponent(review.productSlug)}`);
                              }}
                              className="font-medium text-coffee hover:underline underline-offset-2"
                            >
                              {review.productName}
                            </a>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-[13px] text-ink-muted leading-relaxed whitespace-pre-line">
                    {review.comment}
                  </p>
                </div>

                {/* Review actions bar: ThumbsUp like/unlike button + count */}
                <div className="mt-3.5 pt-2.5 border-t border-line/80 flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggleLike(review)}
                      disabled={isPending}
                      aria-pressed={review.likedByMe}
                      aria-disabled={review.isOwner || undefined}
                      aria-label={
                        review.isOwner
                          ? `You cannot like your own review (${review.likeCount} likes)`
                          : review.likedByMe
                            ? `Unlike review by ${review.user.name}`
                            : `Like review by ${review.user.name}`
                      }
                      title={
                        review.isOwner
                          ? 'You cannot like your own review'
                          : review.likedByMe
                            ? 'Remove like'
                            : 'Helpful review'
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-medium transition-all duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee ${
                        review.likedByMe
                          ? 'bg-coffee text-cream border-coffee cursor-pointer'
                          : review.isOwner
                            ? 'bg-canvas text-ink-subtle border-line opacity-65 cursor-not-allowed'
                            : 'bg-canvas text-ink-muted border-line hover:border-coffee/50 hover:text-coffee cursor-pointer'
                      } ${isPending ? 'opacity-70 cursor-wait' : ''}`}
                    >
                      <ThumbsUp
                        className={`w-3 h-3 transition-transform duration-150 ${
                          review.likedByMe ? 'fill-current scale-105' : ''
                        }`}
                        aria-hidden="true"
                      />
                      <span>{review.likedByMe ? 'Liked' : 'Like'}</span>
                    </button>

                    <span
                      className="text-xs font-medium text-ink-muted tabular-nums"
                      aria-label={`${review.likeCount} ${
                        review.likeCount === 1 ? 'like' : 'likes'
                      }`}
                    >
                      {review.likeCount}
                    </span>
                  </div>

                  {review.isOwner && (
                    <div className="inline-flex items-center gap-2">
                      {isConfirmingDelete ? (
                        <>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => void handleDeleteReview(review.id)}
                            className="text-[11px] font-medium text-red-700 hover:underline underline-offset-4 cursor-pointer disabled:opacity-60"
                          >
                            {isDeleting ? 'Removing…' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-[11px] text-ink-subtle hover:text-ink cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(review.id)}
                          aria-label="Delete your review"
                          className="inline-flex items-center gap-1 text-[11px] text-ink-subtle hover:text-red-700 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
