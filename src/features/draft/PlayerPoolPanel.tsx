import { useState } from 'react';
import { ArrowRight, CheckCircle } from '@phosphor-icons/react';
import { Avatar } from '../../components/common/Avatar';
import { EloBadge } from '../../components/common/EloBadge';
import { ROLES, getSeriesFormat } from '../../constants/game';
import { useMatchStore } from '../../store/useMatchStore';
import type { Player, TeamKey } from '../../types/match';

interface PlayerPoolPanelProps {
  pool: Player[];
  turnTeam: TeamKey | null;
  canPick: boolean;
  isHost: boolean;
  avgA: number;
  avgB: number;
}

export function PlayerPoolPanel({
  pool,
  turnTeam,
  canPick,
  isHost,
  avgA,
  avgB
}: PlayerPoolPanelProps) {
  const serverState = useMatchStore((s) => s.serverState);
  const sendAction = useMatchStore((s) => s.sendAction);
  const seriesFormat = getSeriesFormat(serverState);
  const [roleFilter, setRoleFilter] = useState<string>('ALL');

  const sortedPool = [...pool].sort((a, b) => b.elo - a.elo);
  const filteredPool =
    roleFilter === 'ALL'
      ? sortedPool
      : sortedPool.filter((p) => p.role === roleFilter);

  const hoverClasses = !canPick
    ? 'border-line bg-inset opacity-75 cursor-default'
    : turnTeam === 'A'
    ? 'border-line bg-inset hover:border-line-strong hover:bg-wash/[0.08] cursor-pointer '
    : 'border-line bg-inset hover:border-warning/70 hover:bg-warning/[0.08] cursor-pointer ';

  return (
    <div className="esports-panel rounded-none overflow-hidden flex flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-line bg-surface px-4 py-3.5">
        <div className="flex items-center gap-2">
          <h3 className="font-display text-sm font-bold tracking-wide text-heading">
            PLAYER POOL
          </h3>
          <span className="font-mono-num rounded-none border border-line bg-wash/5 px-2 py-0.5 text-xs font-bold text-heading">
            {pool.length}
          </span>
        </div>
        <span className="font-mono-num text-[11px] text-body">1-2-2-2-1 SNAKE</span>
      </div>

      {pool.length > 0 ? (
        <>
          {/* Compact Role Filter Chips */}
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-line bg-inset px-3.5 py-2.5">
            <button
              type="button"
              onClick={() => setRoleFilter('ALL')}
              className={`shrink-0 rounded-none px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                roleFilter === 'ALL'
                  ? 'bg-accent text-ink'
                  : 'bg-wash/5 text-body hover:bg-wash/10 hover:text-heading'
              }`}
            >
              全部
            </button>
            {ROLES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`shrink-0 rounded-none px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  roleFilter === r
                    ? 'bg-accent text-ink'
                    : 'bg-wash/5 text-body hover:bg-wash/10 hover:text-heading'
                }`}
              >
                {r.split(' ')[0]}
              </button>
            ))}
          </div>

          <div className="space-y-2 p-3.5">
            {filteredPool.length > 0 ? (
              filteredPool.map((player) => (
                <button
                  key={player.id}
                  type="button"
                  disabled={!canPick}
                  onClick={() => {
                    if (canPick) {
                      void sendAction('draft:pick', { playerId: player.id });
                    }
                  }}
                  className={`group flex w-full items-center justify-between gap-2.5 rounded-none border px-3 py-2.5 text-left transition ${hoverClasses}`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <Avatar
                      name={player.name}
                      color={player.color}
                      avatarUrl={player.avatarUrl}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-heading">{player.name}</div>
                      <div className="font-mono-num text-[11px] text-body">
                        {player.role}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <EloBadge elo={player.elo} highlight compact />
                    {canPick ? (
                      <span
                        className={`font-display hidden sm:inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold opacity-0 transition group-hover:opacity-100 ${
                          turnTeam === 'A'
                            ? 'bg-wash/20 text-team-a'
                            : 'bg-warning/20 text-heading'
                        }`}
                      >
                        选入
                      </span>
                    ) : null}
                  </div>
                </button>
              ))
            ) : (
              <div className="rounded-none border border-dashed border-line py-8 text-center text-xs text-body">
                当前位置筛选下暂无待选队员
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
          <CheckCircle size={40} weight="fill" className="text-positive" />
          <div className="font-display text-lg font-bold text-positive">
            5EPL 选人全部完成
          </div>
          <div className="font-mono-num rounded-none border border-line bg-inset px-3 py-1.5 text-xs text-body">
            双队均分差：{Math.abs(avgA - avgB)} ELO
          </div>
          {isHost ? (
            <button
              type="button"
              onClick={() => void sendAction('veto:start')}
              className="font-display mt-2 inline-flex items-center gap-2 rounded-none bg-accent px-5 py-2.5 text-xs font-bold tracking-wider text-ink shadow-none transition hover:bg-accent  cursor-pointer"
            >
              <span>开始 {seriesFormat} 地图 BP</span>
              <ArrowRight size={14} weight="bold" />
            </button>
          ) : (
            <p className="text-xs text-body">等待房主开启 {seriesFormat} 地图 BP</p>
          )}
        </div>
      )}
    </div>
  );
}
