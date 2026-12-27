import { useEffect, useState } from 'react';

const NAV_EVENT = 'alder:navigate';

export type AppRoute =
  | { type: 'home' }
  | { type: 'product'; slug: string }
  | { type: 'login'; next?: string }
  | { type: 'register'; next?: string }
  | { type: 'profile' }
  | { type: 'not-found'; path: string };

export function sanitizeNextPath(raw: string | null): string | undefined {
  if (!raw) return undefined;
  // Allow only relative same-origin paths starting with a single slash
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) {
    return undefined;
  }
  return raw;
}

export function parseRoute(pathname: string, search = ''): AppRoute {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search);
  const next = sanitizeNextPath(params.get('next'));

  if (normalized === '/') {
    return { type: 'home' };
  }

  if (normalized === '/auth/login') {
    return { type: 'login', next };
  }

  if (normalized === '/auth/register') {
    return { type: 'register', next };
  }

  if (normalized === '/auth/profile') {
    return { type: 'profile' };
  }

  const menuMatch = normalized.match(/^\/menu\/([^/]+)$/);
  if (menuMatch) {
    return { type: 'product', slug: decodeURIComponent(menuMatch[1]) };
  }

  return { type: 'not-found', path: normalized };
}

export function navigateTo(target: string, options?: { replace?: boolean }) {
  if (typeof window === 'undefined') return;

  const [beforeHash, rawHash] = target.split('#');
  const [rawPath, rawQuery] = (beforeHash || '/').split('?');
  const nextPath = rawPath || '/';
  const query = rawQuery ? `?${rawQuery}` : '';
  const hash = rawHash ? `#${rawHash}` : '';
  const nextUrl = `${nextPath}${query}${hash}`;
  const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

  if (nextUrl !== currentUrl) {
    if (options?.replace) {
      window.history.replaceState(null, '', nextUrl);
    } else {
      window.history.pushState(null, '', nextUrl);
    }
    window.dispatchEvent(new CustomEvent(NAV_EVENT));
  }

  if (rawHash) {
    window.requestAnimationFrame(() => {
      const el = document.getElementById(rawHash);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

export function useAppRoute(): AppRoute {
  const [locationState, setLocationState] = useState(() => ({
    pathname: typeof window === 'undefined' ? '/' : window.location.pathname,
    search: typeof window === 'undefined' ? '' : window.location.search,
  }));

  useEffect(() => {
    const sync = () => {
      setLocationState({
        pathname: window.location.pathname,
        search: window.location.search,
      });
    };

    window.addEventListener('popstate', sync);
    window.addEventListener(NAV_EVENT, sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener(NAV_EVENT, sync);
    };
  }, []);

  return parseRoute(locationState.pathname, locationState.search);
}
