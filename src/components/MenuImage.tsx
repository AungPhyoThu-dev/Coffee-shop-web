import { useEffect, useState } from 'react';
import { Coffee, Croissant } from 'lucide-react';
import type { MenuCategory } from '../data/menu';

interface MenuImageProps {
  src?: string | null;
  alt: string;
  category?: MenuCategory | 'cafe';
  label?: string;
  className?: string;
  loading?: 'eager' | 'lazy';
  decoding?: 'async' | 'sync' | 'auto';
  fetchPriority?: 'high' | 'low' | 'auto';
}

export function MenuImage({
  src,
  alt,
  category = 'cafe',
  label,
  className = 'w-full h-full object-cover',
  loading = 'lazy',
  decoding = 'async',
  fetchPriority,
}: MenuImageProps) {
  const trimmedSrc = src?.trim() ?? '';
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [trimmedSrc]);

  if (!trimmedSrc || failed) {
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
      src={trimmedSrc}
      alt={alt}
      loading={loading}
      decoding={decoding}
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
