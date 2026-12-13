import { getAvatarToneClass, SAFE_AVATAR_RE } from '../../constants/game';

export type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: 'h-7 w-7 text-[11px] rounded-none',
  md: 'h-10 w-10 text-xs rounded-none',
  lg: 'h-14 w-14 text-base rounded-none',
  xl: 'h-16 w-16 text-lg rounded-none'
};

interface AvatarProps {
  name?: string;
  color?: string | null;
  avatarUrl?: string | null;
  size?: AvatarSize;
  badgeOverride?: string | null;
  className?: string;
}

export function Avatar({
  name = 'P',
  color,
  avatarUrl,
  size = 'md',
  badgeOverride = null,
  className = ''
}: AvatarProps) {
  const sizeCls = SIZE_CLASSES[size];
  const safeUrl = typeof avatarUrl === 'string' && SAFE_AVATAR_RE.test(avatarUrl) ? avatarUrl : '';

  if (safeUrl) {
    return (
      <img
        src={safeUrl}
        alt={name}
        className={`${sizeCls} shrink-0 object-cover border border-line bg-surface select-none ${className}`}
      />
    );
  }

  const label = badgeOverride || (name.trim() || 'P').slice(0, 2).toUpperCase();
  const toneCls = getAvatarToneClass(color);

  return (
    <div
      className={`${sizeCls} ${toneCls} font-display shrink-0 inline-flex items-center justify-center font-bold border border-line select-none ${className}`}
      aria-label={name}
    >
      {label}
    </div>
  );
}
