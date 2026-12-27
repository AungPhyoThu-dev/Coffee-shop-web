import { useState } from 'react';

interface UserAvatarProps {
  name: string;
  photoURL?: string;
  size?: 'sm' | 'lg';
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'A';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function UserAvatar({ name, photoURL, size = 'sm' }: UserAvatarProps) {
  const [imgError, setImgError] = useState(false);
  const safeUrl = photoURL && photoURL.startsWith('https://') && !imgError ? photoURL : '';

  const sizeClass =
    size === 'lg'
      ? 'w-20 h-20 text-2xl'
      : 'w-9 h-9 text-xs';

  if (safeUrl) {
    return (
      <img
        src={safeUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClass} rounded-full object-cover border border-line bg-surface-beige shrink-0`}
      />
    );
  }

  return (
    <span
      aria-label={name}
      className={`${sizeClass} rounded-full bg-coffee text-cream font-medium inline-flex items-center justify-center shrink-0 select-none`}
    >
      {getInitials(name)}
    </span>
  );
}
