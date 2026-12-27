import { ChevronRight } from 'lucide-react';
import { formatPrice, type MenuItem } from '../data/menu';
import { navigateTo } from '../lib/navigation';

interface MenuRowProps {
  item: MenuItem;
}

export function MenuRow({ item }: MenuRowProps) {
  const href = `/menu/${item.slug}`;

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigateTo(href);
  };

  return (
    <li className="border-b border-line last:border-b-0">
      <a
        href={href}
        onClick={handleClick}
        className="group py-4 flex items-baseline justify-between gap-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coffee rounded-sm"
      >
        <div className="min-w-0">
          <h4 className="font-display text-lg font-medium text-ink group-hover:text-coffee transition-colors inline-flex items-center gap-1.5">
            <span>{item.name}</span>
            <ChevronRight
              className="w-3.5 h-3.5 text-ink-subtle opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0"
              aria-hidden="true"
            />
          </h4>
          <p className="mt-1 text-sm text-ink-muted leading-relaxed max-w-md">
            {item.description}
          </p>
        </div>
        <span className="text-[15px] font-semibold text-coffee tabular-nums shrink-0">
          {formatPrice(item.price)}
        </span>
      </a>
    </li>
  );
}
