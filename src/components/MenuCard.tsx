import { formatPrice, type MenuItem } from '../data/menu';
import { navigateTo } from '../lib/navigation';
import { MenuImage } from './MenuImage';

interface MenuCardProps {
  item: MenuItem;
}

export function MenuCard({ item }: MenuCardProps) {
  const href = `/menu/${item.slug}`;

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigateTo(href);
  };

  return (
    <article className="group flex flex-col h-full bg-surface rounded-xl border border-line overflow-hidden transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-[0_10px_28px_-12px_rgba(42,30,23,0.14)]">
      <a
        href={href}
        onClick={handleClick}
        className="flex flex-col h-full focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-coffee"
      >
        <div className="aspect-[4/3] w-full overflow-hidden bg-surface-beige">
          <MenuImage
            src={item.image}
            alt={item.imageAlt}
            category={item.category}
            label={item.name}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        </div>

        <div className="p-5 flex flex-col flex-1">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="font-display text-xl font-medium text-ink leading-snug group-hover:text-coffee transition-colors">
              {item.name}
            </h3>
            <span className="text-[15px] font-semibold text-coffee tabular-nums shrink-0">
              {formatPrice(item.price)}
            </span>
          </div>

          <p className="mt-2 text-sm text-ink-muted leading-relaxed flex-1">
            {item.description}
          </p>
        </div>
      </a>
    </article>
  );
}
