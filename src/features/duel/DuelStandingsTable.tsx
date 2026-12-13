import { Fire, SignOut, Trophy, UserCheck } from '@phosphor-icons/react';
import { Avatar } from '../../components/common/Avatar';
import { StatusDot } from '../../components/common/StatusDot';
import { useMatchStore } from '../../store/useMatchStore';
import type { DuelStanding } from '../../types/match';

interface DuelStandingsTableProps {
  standings: DuelStanding[];
  myPlayerId: string | null;
  isHost: boolean;
  completed: boolean;
}

export function DuelStandingsTable({
  standings,
  myPlayerId,
  isHost,
  completed
}: DuelStandingsTableProps) {
  const sendAction = useMatchStore((s) => s.sendAction);
  const openModal = useMatchStore((s) => s.openModal);

  return (
    <div className="esports-panel rounded-none overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <Trophy size={16} weight="fill" className="text-heading" />
          <h3 className="font-display text-sm font-bold tracking-wide text-heading">
            LIVE STANDINGS // 实时单挑排位榜
          </h3>
        </div>
        <span className="font-mono-num text-[11px] text-body">
          排序：胜场 → 净胜回合 → 对手分 → 实时排位分
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="font-mono-num border-b border-line bg-inset text-[10px] uppercase tracking-wider text-body">
              <th className="px-3 py-2.5">#</th>
              <th className="px-3 py-2.5">选手</th>
              <th className="px-2.5 py-2.5 text-center">战绩 (W-L)</th>
              <th className="px-2.5 py-2.5 text-center">净胜</th>
              <th className="px-2.5 py-2.5 text-center" title="所有已交手对手的胜场之和">
                对手分
              </th>
              <th className="px-3 py-2.5 text-right">单挑排位分 (起始1000)</th>
              {isHost && !completed ? <th className="px-3 py-2.5 text-right">管理</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {standings.map((st) => {
              const isMe = myPlayerId === st.playerId;
              const diffTxt = st.roundDiff > 0 ? `+${st.roundDiff}` : `${st.roundDiff}`;
              const deltaTxt =
                st.ratingDelta > 0 ? `+${st.ratingDelta}` : `${st.ratingDelta}`;
              const rankBadgeClass =
                st.rank === 1
                  ? 'bg-warning/20 text-heading border-warning/50'
                  : st.rank === 2
                  ? 'bg-wash/20 text-heading border-line/40'
                  : st.rank === 3
                  ? 'bg-warning/20 text-heading border-warning/40'
                  : 'bg-wash/5 text-body border-line';

              return (
                <tr
                  key={st.playerId}
                  className={`transition ${
                    st.withdrawn
                      ? 'opacity-50 bg-warning/10'
                      : isMe
                      ? 'bg-accent/[0.08]'
                      : 'hover:bg-wash/[0.02]'
                  }`}
                >
                  <td className="px-3 py-2.5">
                    <span
                      className={`font-mono-num inline-flex h-6 w-6 items-center justify-center rounded-none border text-[11px] font-bold ${rankBadgeClass}`}
                    >
                      {st.rank}
                    </span>
                  </td>

                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2 min-w-[120px]">
                      <StatusDot status={st.online ? 'online' : 'offline'} />
                      <Avatar
                        name={st.name}
                        color={st.color}
                        avatarUrl={st.avatarUrl}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-bold text-heading">{st.name}</span>
                          {isMe ? (
                            <span className="font-mono-num rounded bg-accent/20 px-1 py-0.2 text-[9px] font-bold text-heading">
                              YOU
                            </span>
                          ) : null}
                          {st.currentStreak >= 2 ? (
                            <span className="font-mono-num inline-flex items-center gap-0.5 rounded bg-warning/20 px-1.5 py-0.2 text-[10px] font-bold text-heading">
                              <Fire size={10} weight="fill" />
                              {st.currentStreak}
                            </span>
                          ) : null}
                          {st.withdrawn ? (
                            <span className="font-mono-num rounded bg-warning/20 px-1.5 py-0.2 text-[9px] font-bold text-heading">
                              已退赛
                            </span>
                          ) : null}
                        </div>
                        <div className="font-mono-num text-[10px] text-muted">
                          种子 #{st.seedRank} · 5E {st.seedElo} · 起 {st.startRating}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="font-mono-num px-2.5 py-2.5 text-center font-bold text-heading">
                    {st.wins}-{st.losses}
                    {st.byes > 0 ? (
                      <span className="ml-1 text-[10px] font-normal text-body">
                        ({st.byes}轮空)
                      </span>
                    ) : null}
                  </td>

                  <td
                    className={`font-mono-num px-2.5 py-2.5 text-center font-bold ${
                      st.roundDiff > 0
                        ? 'text-positive'
                        : st.roundDiff < 0
                        ? 'text-heading'
                        : 'text-body'
                    }`}
                  >
                    {diffTxt}
                  </td>

                  <td className="font-mono-num px-2.5 py-2.5 text-center text-body">
                    {st.buchholz}
                  </td>

                  <td className="font-mono-num px-3 py-2.5 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <span className="font-bold text-heading">{st.rating}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          st.ratingDelta > 0
                            ? 'bg-wash/20 text-positive'
                            : st.ratingDelta < 0
                            ? 'bg-warning/20 text-heading'
                            : 'bg-wash/6 text-body'
                        }`}
                      >
                        {deltaTxt}
                      </span>
                    </div>
                  </td>

                  {isHost && !completed ? (
                    <td className="px-3 py-2.5 text-right">
                      {st.withdrawn ? (
                        <button
                          type="button"
                          onClick={() =>
                            void sendAction('duel:withdrawPlayer', {
                              playerId: st.playerId,
                              withdrawn: false
                            })
                          }
                          className="inline-flex items-center gap-1 rounded border border-line-strong bg-wash/12 px-2 py-0.5 text-[10px] font-bold text-heading hover:bg-positive hover:text-ink cursor-pointer"
                        >
                          <UserCheck size={11} weight="bold" />
                          <span>恢复</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            openModal({
                              kind: 'confirm',
                              title: `标记 ${st.name} 中途退赛`,
                              message: `标记退赛后，${st.name} 将保留已打战绩与排位分，后续轮次不再配对；若当前轮有未完赛对局将自动判对手 FF 胜出。`,
                              confirmLabel: '确认退赛',
                              danger: true,
                              onConfirm: async () => {
                                await sendAction('duel:withdrawPlayer', {
                                  playerId: st.playerId,
                                  withdrawn: true
                                });
                              }
                            })
                          }
                          className="inline-flex items-center gap-1 rounded border border-warning/35 bg-warning/10 px-2 py-0.5 text-[10px] font-semibold text-heading hover:bg-warning hover:text-ink cursor-pointer"
                        >
                          <SignOut size={11} weight="bold" />
                          <span>退赛</span>
                        </button>
                      )}
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
