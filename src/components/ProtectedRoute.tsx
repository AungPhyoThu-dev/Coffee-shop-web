import { useEffect, useRef, type ReactNode } from 'react';
import { ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../contexts/AuthContext';
import { navigateTo } from '../lib/navigation';

interface ProtectedRouteProps {
  intendedPath: string;
  requireAdmin?: boolean;
  children: ReactNode;
}

export function ProtectedRoute({
  intendedPath,
  requireAdmin = false,
  children,
}: ProtectedRouteProps) {
  const { user, authReady, isAuthenticated } = useAuth();
  const notifiedRef = useRef(false);

  useEffect(() => {
    if (!authReady) return;
    if (!isAuthenticated) {
      if (!notifiedRef.current) {
        notifiedRef.current = true;
        toast.error('Please login first.');
      }
      navigateTo(`/auth/login?next=${encodeURIComponent(intendedPath)}`, { replace: true });
    } else {
      notifiedRef.current = false;
    }
  }, [authReady, isAuthenticated, intendedPath]);

  if (!authReady) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-5 bg-canvas">
        <div className="flex flex-col items-center gap-3 text-ink-muted">
          <div className="w-6 h-6 rounded-full border-2 border-line border-t-coffee animate-spin" />
          <p className="text-sm">Checking your account…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (requireAdmin && !user?.isAdmin) {
    return (
      <section className="min-h-[65vh] bg-canvas px-5 sm:px-8 py-16 flex items-center justify-center">
        <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-[0_14px_34px_-22px_rgba(42,30,23,0.16)]">
          <div className="w-12 h-12 mx-auto rounded-full bg-surface-beige flex items-center justify-center text-coffee mb-4">
            <ShieldAlert className="w-6 h-6 stroke-[1.75]" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-medium text-ink">
            Admin access required
          </h1>
          <p className="mt-2 text-sm text-ink-muted leading-relaxed">
            This area is restricted to Alder Café administrators. Please sign in with an admin account to manage products.
          </p>
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigateTo('/');
            }}
            className="mt-6 inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-cream bg-coffee hover:bg-coffee-hover rounded-lg transition-colors"
          >
            Back to Home
          </a>
        </div>
      </section>
    );
  }

  return <>{children}</>;
}
