import { ArrowLeft, Coffee } from 'lucide-react';
import { navigateTo } from '../lib/navigation';

export function NotFoundPage() {
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    navigateTo(href);
  };

  return (
    <section className="min-h-[65vh] flex items-center justify-center px-5 sm:px-8 py-20 bg-canvas">
      <div className="max-w-md w-full text-center">
        <div className="w-12 h-12 rounded-full bg-surface-beige text-coffee flex items-center justify-center mx-auto mb-6">
          <Coffee className="w-5 h-5 stroke-[1.75]" aria-hidden="true" />
        </div>
        <p className="text-xs font-medium text-ink-subtle tracking-wide mb-2">
          Menu Item Not Found
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-medium text-ink">
          We couldn’t find that item.
        </h1>
        <p className="mt-3 text-sm sm:text-base text-ink-muted leading-relaxed">
          The menu link may have changed or been mistyped. Explore our current coffee and bakery selections below.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <a
            href="/#coffee"
            onClick={(e) => handleLink(e, '/#coffee')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-cream bg-coffee hover:bg-coffee-hover rounded-lg transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Menu</span>
          </a>
          <a
            href="/"
            onClick={(e) => handleLink(e, '/')}
            className="text-sm font-medium text-ink hover:text-coffee underline underline-offset-4 decoration-line hover:decoration-coffee transition-colors whitespace-nowrap"
          >
            Return Home
          </a>
        </div>
      </div>
    </section>
  );
}
