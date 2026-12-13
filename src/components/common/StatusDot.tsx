interface StatusDotProps {
  status: 'online' | 'reconnecting' | 'offline';
  title?: string;
}

export function StatusDot({ status, title }: StatusDotProps) {
  const cls =
    status === 'online'
      ? 'bg-positive shadow-none'
      : status === 'reconnecting'
      ? 'bg-warning animate-pulse'
      : 'bg-wash';

  return <span className={`inline-block h-2 w-2 rounded-full shrink-0 ${cls}`} title={title} />;
}
