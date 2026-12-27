import { useEffect, useState } from 'react';
import { ArrowLeft, LogOut } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth, type AuthUser } from '../contexts/AuthContext';
import { navigateTo } from '../lib/navigation';
import { UserAvatar } from './UserAvatar';

function formatMemberDate(value?: string | null): string {
  if (!value) return 'Recently joined';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Recently joined';
  return parsed.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function ProfilePage() {
  const { user, logout } = useAuth();
  const [serverUser, setServerUser] = useState<AuthUser | null>(user);
  const [signingOut, setSigningOut] = useState(false);

  // Verify authentication server-side against /api/auth/profile (isAuth)
  useEffect(() => {
    let active = true;
    fetch('/api/auth/profile', {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    })
      .then(async (res) => {
        if (!active) return;
        if (res.status === 401) {
          toast.error('Please login first.');
          navigateTo('/auth/login?next=%2Fauth%2Fprofile', { replace: true });
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as { user: AuthUser };
          setServerUser(data.user);
        }
      })
      .catch(() => {
        // Ignore transient network hiccups when context user is already loaded
      });
    return () => {
      active = false;
    };
  }, []);

  const currentUser = serverUser ?? user;
  if (!currentUser) return null;

  const providerLabel = 'Email & Password';
  const memberSince = formatMemberDate(currentUser.createdAt);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      toast.success('You have been logged out.');
      navigateTo('/', { replace: true });
    } catch {
      toast.error('Unable to log out. Please try again.');
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <section className="min-h-[75vh] bg-canvas px-5 sm:px-8 py-12 lg:py-20">
      <div className="max-w-2xl mx-auto">
        <a
          href="/#coffee"
          onClick={(e) => {
            e.preventDefault();
            navigateTo('/#coffee');
          }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-coffee hover:text-coffee-hover transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Menu</span>
        </a>

        <div className="bg-surface rounded-2xl border border-line p-7 sm:p-10 shadow-[0_14px_34px_-22px_rgba(42,30,23,0.14)]">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6 pb-8 border-b border-line">
            <UserAvatar
              name={currentUser.name}
              photoURL={currentUser.image ?? undefined}
              size="lg"
            />

            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-ink-subtle tracking-wide mb-1">
                Member Profile
              </p>
              <h1 className="font-display text-3xl font-medium text-ink truncate">
                {currentUser.name}
              </h1>
              <p className="mt-1 text-sm text-ink-muted truncate">{currentUser.email}</p>
            </div>
          </div>

          <div className="py-8 border-b border-line">
            <h2 className="text-sm font-semibold text-ink mb-5">Account Information</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <dt className="text-xs text-ink-subtle mb-1">Full Name</dt>
                <dd className="text-sm font-medium text-ink">{currentUser.name}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-subtle mb-1">Email Address</dt>
                <dd className="text-sm font-medium text-ink break-all">{currentUser.email}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-subtle mb-1">Sign-in Method</dt>
                <dd className="text-sm font-medium text-ink">{providerLabel}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-subtle mb-1">Member Since</dt>
                <dd className="text-sm font-medium text-ink tabular-nums">{memberSince}</dd>
              </div>
            </dl>
          </div>

          <div className="pt-7 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-ink-subtle">
              Sessions are stored securely as SHA-256 hashes in MongoDB.
            </p>
            <button
              type="button"
              disabled={signingOut}
              onClick={handleLogout}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-cream bg-coffee hover:bg-coffee-hover rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>{signingOut ? 'Logging out…' : 'Logout'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
