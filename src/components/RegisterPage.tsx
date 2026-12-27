import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../contexts/AuthContext';
import { CAFE_INFO } from '../data/menu';
import { navigateTo } from '../lib/navigation';

interface RegisterPageProps {
  next?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function RegisterPage({ next }: RegisterPageProps) {
  const { authReady, isAuthenticated, registerWithEmail } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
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

    const cleanedName = fullName.trim();
    const cleanedEmail = email.trim();

    if (cleanedName.length < 1 || cleanedName.length > 120) {
      setError('Please enter your full name.');
      return;
    }
    if (!cleanedEmail || !EMAIL_PATTERN.test(cleanedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await registerWithEmail(cleanedName, cleanedEmail, password);
      toast.success('Your account has been created successfully.', {
        id: 'auth-register-success',
      });
      navigateTo('/auth/login', { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create account.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const loginHref = next ? `/auth/login?next=${encodeURIComponent(next)}` : '/auth/login';

  return (
    <section className="min-h-[75vh] bg-canvas px-5 sm:px-8 py-14 lg:py-20 flex items-center justify-center">
      <div className="w-full max-w-md bg-surface rounded-2xl border border-line p-7 sm:p-9 shadow-[0_14px_34px_-22px_rgba(42,30,23,0.16)]">
        <div className="mb-7">
          <p className="text-xs font-medium text-ink-subtle tracking-wide mb-2">
            {CAFE_INFO.fullName}
          </p>
          <h1 className="font-display text-3xl font-medium tracking-tight text-ink">
            Create an account
          </h1>
          <p className="mt-2 text-sm text-ink-muted leading-relaxed">
            Join us for a simple café member profile using your email address.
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
            <label htmlFor="register-name" className="block text-sm font-medium text-ink mb-1.5">
              Full name
            </label>
            <input
              id="register-name"
              type="text"
              autoComplete="name"
              required
              maxLength={120}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Clara Bennett"
              className="w-full h-11 px-3.5 text-sm bg-canvas border border-line rounded-lg text-ink placeholder:text-ink-subtle focus:outline-none focus:border-coffee"
            />
          </div>

          <div>
            <label htmlFor="register-email" className="block text-sm font-medium text-ink mb-1.5">
              Email address
            </label>
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-11 px-3.5 text-sm bg-canvas border border-line rounded-lg text-ink placeholder:text-ink-subtle focus:outline-none focus:border-coffee"
            />
          </div>

          <div>
            <label htmlFor="register-password" className="block text-sm font-medium text-ink mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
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

          <div>
            <label htmlFor="register-confirm" className="block text-sm font-medium text-ink mb-1.5">
              Confirm password
            </label>
            <div className="relative">
              <input
                id="register-confirm"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full h-11 pl-3.5 pr-11 text-sm bg-canvas border border-line rounded-lg text-ink placeholder:text-ink-subtle focus:outline-none focus:border-coffee"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center rounded-md text-ink-subtle hover:text-ink cursor-pointer"
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 mt-2 text-sm font-medium text-cream bg-coffee hover:bg-coffee-hover rounded-lg transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee"
          >
            {submitting ? 'Creating account…' : 'Register'}
          </button>
        </form>

        <p className="mt-6 pt-5 border-t border-line text-center text-sm text-ink-muted">
          Already have an account?{' '}
          <a
            href={loginHref}
            onClick={(e) => {
              e.preventDefault();
              navigateTo(loginHref);
            }}
            className="font-medium text-coffee hover:underline underline-offset-4"
          >
            Login
          </a>
        </p>
      </div>
    </section>
  );
}
