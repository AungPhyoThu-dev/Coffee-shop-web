import { useState } from 'react';
import { Coffee, Croissant } from 'lucide-react';
import type { MenuCategory } from '../data/menu';

interface MenuImageProps {
  src: string;
  alt: string;
  category?: MenuCategory | 'cafe';
  label?: string;
  className?: string;
}

export function MenuImage({
  src,
  alt,
  category = 'cafe',
  label,
  className = 'w-full h-full object-cover',
}: MenuImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full flex flex-col items-center justify-center gap-3 bg-surface-beige text-ink-subtle p-6 text-center"
      >
        {category === 'bakery' ? (
          <Croissant className="w-7 h-7 stroke-[1.5]" aria-hidden="true" />
        ) : (
          <Coffee className="w-7 h-7 stroke-[1.5]" aria-hidden="true" />
        )}
        {label && <span className="text-sm font-medium text-ink-muted">{label}</span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
