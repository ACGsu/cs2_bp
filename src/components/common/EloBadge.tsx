import { getEloTier } from '../../constants/game';

interface EloBadgeProps {
  elo: number;
  highlight?: boolean;
  compact?: boolean;
}

export function EloBadge({ elo, highlight = false, compact = false }: EloBadgeProps) {
  const tier = getEloTier(elo);

  return (
    <div className="inline-flex items-center gap-1.5 shrink-0">
      <span
        className={`font-display inline-flex items-center justify-center rounded px-1.5 py-0.5 text-[10px] font-bold leading-none ${tier.badgeClass}`}
      >
        {tier.label}
      </span>
      <span
        className={`font-mono-num font-bold leading-none ${
          compact ? 'text-xs' : 'text-sm'
        } ${highlight ? 'text-heading' : 'text-heading'}`}
      >
        {elo}
      </span>
    </div>
  );
}
