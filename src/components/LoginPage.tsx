import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../contexts/AuthContext';
import { CAFE_INFO } from '../data/menu';
import { navigateTo } from '../lib/navigation';

interface LoginPageProps {
  next?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage({ next }: LoginPageProps) {
  const { authReady, isAuthenticated, loginWithEmail } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const destination = next ?? '/';

  useEffect(() => {
    if (authReady && isAuthenticated && !submitting) {
      navigateTo(destination, { replace: true });
    }
  }, [authReady, isAuthenticated, destination, submitting]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await loginWithEmail(trimmedEmail, password, rememberMe);
      toast.success('Welcome back!', { id: 'auth-login-success' });
      navigateTo(destination, { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid email or password.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const registerHref = next
    ? `/auth/register?next=${encodeURIComponent(next)}`
    : '/auth/register';

  return (
    <section className="min-h-[75vh] bg-canvas px-5 sm:px-8 py-14 lg:py-20 flex items-center justify-center">
      <div className="w-full max-w-md bg-surface rounded-2xl border border-line p-7 sm:p-9 shadow-[0_14px_34px_-22px_rgba(42,30,23,0.16)]">
        <div className="mb-7">
          <p className="text-xs font-medium text-ink-subtle tracking-wide mb-2">
            {CAFE_INFO.fullName}
          </p>
          <h1 className="font-display text-3xl font-medium tracking-tight text-ink">
            Welcome back
          </h1>
          <p className="mt-2 text-sm text-ink-muted leading-relaxed">
            Sign in to view your café profile and account details.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-ink mb-1.5">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-11 px-3.5 text-sm bg-canvas border border-line rounded-lg text-ink placeholder:text-ink-subtle focus:outline-none focus:border-coffee"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-ink mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full h-11 pl-3.5 pr-11 text-sm bg-canvas border border-line rounded-lg text-ink placeholder:text-ink-subtle focus:outline-none focus:border-coffee"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center rounded-md text-ink-subtle hover:text-ink cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-ink-muted cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-line accent-coffee cursor-pointer"
              />
              <span>Remember me for 7 days</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 mt-2 text-sm font-medium text-cream bg-coffee hover:bg-coffee-hover rounded-lg transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee"
          >
            {submitting ? 'Signing in…' : 'Login'}
          </button>
        </form>

        <p className="mt-6 pt-5 border-t border-line text-center text-sm text-ink-muted">
          Don’t have an account?{' '}
          <a
            href={registerHref}
            onClick={(e) => {
              e.preventDefault();
              navigateTo(registerHref);
            }}
            className="font-medium text-coffee hover:underline underline-offset-4"
          >
            Register
          </a>
        </p>
      </div>
    </section>
  );
}
