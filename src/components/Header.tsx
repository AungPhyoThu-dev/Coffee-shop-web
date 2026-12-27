import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Coffee, LayoutGrid, LogOut, Menu, User as UserIcon, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../contexts/AuthContext';
import { CAFE_INFO, NAV_LINKS } from '../data/menu';
import { navigateTo } from '../lib/navigation';
import { UserAvatar } from './UserAvatar';

export function Header() {
  const { user, authReady, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const displayName = user?.name || 'Account';
  const displayEmail = user?.email || '';
  const photoURL = user?.image || '';

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setMobileOpen(false);
    setDropdownOpen(false);
    navigateTo(href);
  };

  const handleLogout = async () => {
    setDropdownOpen(false);
    setMobileOpen(false);
    try {
      await logout();
      toast.success('You have been logged out.');
      navigateTo('/', { replace: true });
    } catch {
      toast.error('Unable to log out. Please try again.');
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-canvas/95 backdrop-blur-sm border-b border-line">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand name & minimal emblem */}
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="inline-flex items-center gap-2 font-display text-2xl font-medium tracking-tight text-ink whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-coffee rounded-sm"
        >
          <Coffee className="w-5 h-5 text-coffee stroke-[1.75] shrink-0" aria-hidden="true" />
          <span>{CAFE_INFO.name}</span>
        </a>

        {/* Zone 2: Desktop navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-ink-muted"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleLinkClick(e, link.href)}
              className="hover:text-ink transition-colors whitespace-nowrap shrink-0 hover:underline underline-offset-4 decoration-coffee/60"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Auth controls on desktop / mobile menu button */}
        <div className="flex items-center gap-3 shrink-0">
          {authReady && isAuthenticated ? (
            <div ref={dropdownRef} className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setDropdownOpen((prev) => !prev)}
                aria-expanded={dropdownOpen}
                aria-haspopup="menu"
                aria-label="Account menu"
                className="inline-flex items-center gap-2 pl-1 pr-2 py-1 rounded-full hover:bg-surface-beige transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee"
              >
                <UserAvatar name={displayName} photoURL={photoURL} size="sm" />
                <ChevronDown
                  className={`w-4 h-4 text-ink-muted transition-transform duration-150 ${
                    dropdownOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {dropdownOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-xl bg-surface border border-line shadow-[0_14px_34px_-16px_rgba(42,30,23,0.22)] py-2 z-50"
                >
                  <div className="px-4 py-2.5 border-b border-line">
                    <p className="text-sm font-medium text-ink truncate">{displayName}</p>
                    <p className="text-xs text-ink-subtle truncate">{displayEmail}</p>
                  </div>
                  <a
                    role="menuitem"
                    href="/auth/profile"
                    onClick={(e) => handleLinkClick(e, '/auth/profile')}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink hover:bg-surface-beige transition-colors"
                  >
                    <UserIcon className="w-4 h-4 text-ink-muted" aria-hidden="true" />
                    <span>Profile</span>
                  </a>
                  {user?.isAdmin && (
                    <a
                      role="menuitem"
                      href="/admin/products"
                      onClick={(e) => handleLinkClick(e, '/admin/products')}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink hover:bg-surface-beige transition-colors"
                    >
                      <LayoutGrid className="w-4 h-4 text-coffee" aria-hidden="true" />
                      <span>Manage Products</span>
                    </a>
                  )}
                  <button
                    role="menuitem"
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink hover:bg-surface-beige transition-colors text-left cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 text-ink-muted" aria-hidden="true" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-3">
              <a
                href="/auth/login"
                onClick={(e) => handleLinkClick(e, '/auth/login')}
                className="text-sm font-medium text-ink hover:text-coffee px-2 py-2 transition-colors whitespace-nowrap shrink-0"
              >
                Login
              </a>
              <a
                href="/auth/register"
                onClick={(e) => handleLinkClick(e, '/auth/register')}
                className="inline-flex items-center px-4 py-2 text-sm font-medium text-cream bg-coffee hover:bg-coffee-hover rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee"
              >
                Register
              </a>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-ink hover:bg-surface-beige transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile"
          className="md:hidden bg-canvas border-b border-line px-5 pb-5 pt-2"
        >
          <ul className="flex flex-col divide-y divide-line">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={(e) => handleLinkClick(e, link.href)}
                  className="block py-3.5 text-base font-medium text-ink hover:text-coffee transition-colors"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="mt-4 pt-4 border-t border-line">
            {authReady && isAuthenticated ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3 pb-2">
                  <UserAvatar name={displayName} photoURL={photoURL} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink truncate">{displayName}</p>
                    <p className="text-xs text-ink-subtle truncate">{displayEmail}</p>
                  </div>
                </div>
                <a
                  href="/auth/profile"
                  onClick={(e) => handleLinkClick(e, '/auth/profile')}
                  className="flex items-center justify-center gap-2 w-full h-11 text-sm font-medium text-ink bg-surface border border-line rounded-lg hover:bg-surface-beige transition-colors"
                >
                  <UserIcon className="w-4 h-4" aria-hidden="true" />
                  <span>Profile</span>
                </a>
                {user?.isAdmin && (
                  <a
                    href="/admin/products"
                    onClick={(e) => handleLinkClick(e, '/admin/products')}
                    className="flex items-center justify-center gap-2 w-full h-11 text-sm font-medium text-coffee bg-surface border border-coffee/30 rounded-lg hover:bg-surface-beige transition-colors"
                  >
                    <LayoutGrid className="w-4 h-4" aria-hidden="true" />
                    <span>Manage Products</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center justify-center gap-2 w-full h-11 text-sm font-medium text-cream bg-coffee hover:bg-coffee-hover rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <a
                  href="/auth/login"
                  onClick={(e) => handleLinkClick(e, '/auth/login')}
                  className="flex items-center justify-center h-11 text-sm font-medium text-ink bg-surface border border-line rounded-lg hover:bg-surface-beige transition-colors"
                >
                  Login
                </a>
                <a
                  href="/auth/register"
                  onClick={(e) => handleLinkClick(e, '/auth/register')}
                  className="flex items-center justify-center h-11 text-sm font-medium text-cream bg-coffee hover:bg-coffee-hover rounded-lg transition-colors"
                >
                  Register
                </a>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
