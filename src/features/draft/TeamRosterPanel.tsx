import { Star } from '@phosphor-icons/react';
import { Avatar } from '../../components/common/Avatar';
import { EloBadge } from '../../components/common/EloBadge';
import { getPlayer, getTeamName } from '../../constants/game';
import type { PublicRoomState, TeamKey } from '../../types/match';

interface TeamRosterPanelProps {
  state: PublicRoomState;
  teamKey: TeamKey;
  playerIds: string[];
  avgElo: number;
  isTurn: boolean;
}

export function TeamRosterPanel({
  state,
  teamKey,
  playerIds,
  avgElo,
  isTurn
}: TeamRosterPanelProps) {
  const isA = teamKey === 'A';
  const glowCls = isTurn ? (isA ? 'team-a-glow' : 'team-b-glow') : '';
  const accentTop = isA ? 'border-t-2 border-t-line-strong' : 'border-t-2 border-t-warning';

  return (
    <div className={`esports-panel rounded-none overflow-hidden transition ${accentTop} ${glowCls}`}>
      <div className="flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3.5">
        <div className="min-w-0">
          <div
            className={`font-mono-num text-[10px] font-bold tracking-wider ${
              isA ? 'text-team-a' : 'text-heading'
            }`}
          >
            TEAM {teamKey}
            {isTurn ? ' · PICKING NOW' : ''}
          </div>
          <h3 className="font-display truncate text-base font-bold text-heading">
            {getTeamName(state, teamKey)}
          </h3>
        </div>
        <div className="text-right shrink-0">
          <div className="font-mono-num text-[10px] text-body">AVG ELO</div>
          <div className="font-mono-num text-lg font-bold text-heading">{avgElo}</div>
        </div>
      </div>

      <div className="space-y-2 p-3.5">
        {[0, 1, 2, 3, 4].map((slotIdx) => {
          const pid = playerIds[slotIdx] || null;
          const player = getPlayer(state, pid);
          if (!player) {
            return (
              <div
                key={slotIdx}
                className="font-mono-num flex items-center justify-between rounded-none border border-dashed border-line bg-inset/60 px-3.5 py-3 text-xs text-muted"
              >
                <span>SLOT 0{slotIdx + 1}</span>
                <span>WAITING...</span>
              </div>
            );
          }

          const isCaptain = slotIdx === 0;
          return (
            <div
              key={player.id}
              className="flex items-center justify-between gap-2.5 rounded-none border border-line bg-inset px-3 py-2.5"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <Avatar
                  name={player.name}
                  color={player.color}
                  avatarUrl={player.avatarUrl}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {isCaptain ? (
                      <Star
                        size={12}
                        weight="fill"
                        className={isA ? 'shrink-0 text-team-a' : 'shrink-0 text-heading'}
                      />
                    ) : null}
                    <span className="truncate text-sm font-bold text-heading">{player.name}</span>
                  </div>
                  <div className="font-mono-num text-[11px] text-body">{player.role}</div>
                </div>
              </div>
              <EloBadge elo={player.elo} compact />
            </div>
          );
        })}
      </div>
    </div>
  );
}
