import { useEffect, useRef, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useAuth } from '../contexts/AuthContext';
import { navigateTo } from '../lib/navigation';

interface ProtectedRouteProps {
  intendedPath: string;
  children: ReactNode;
}

export function ProtectedRoute({ intendedPath, children }: ProtectedRouteProps) {
  const { authReady, isAuthenticated } = useAuth();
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

  return <>{children}</>;
}
