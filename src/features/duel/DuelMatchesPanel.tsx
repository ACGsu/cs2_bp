import { useState } from 'react';
import {
  ArrowCounterClockwise,
  Check,
  Clock,
  ListChecks,
  PencilSimple,
  Play,
  X
} from '@phosphor-icons/react';
import { useMatchStore } from '../../store/useMatchStore';
import type { DuelMatch, DuelParticipant } from '../../types/match';

interface DuelMatchesPanelProps {
  matches: DuelMatch[];
  currentRound: number;
  openStageNums: number[];
  busyPlayerIds: Set<string>;
  participantById: Map<string, DuelParticipant>;
  isHost: boolean;
  completed: boolean;
}

export function DuelMatchesPanel({
  matches,
  currentRound,
  openStageNums,
  busyPlayerIds,
  participantById,
  isHost,
  completed
}: DuelMatchesPanelProps) {
  const sendAction = useMatchStore((s) => s.sendAction);
  const pushToast = useMatchStore((s) => s.pushToast);

  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);
  const [editS1, setEditS1] = useState('');
  const [editS2, setEditS2] = useState('');

  const queuedMatches = matches
    .filter((m) => m.round === currentRound && m.status === 'queued')
    .sort((a, b) => a.orderInRound - b.orderInRound);

  const settledMatches = matches
    .filter((m) => m.status === 'completed' || m.status === 'bye')
    .sort((a, b) => {
      if (b.round !== a.round) return b.round - a.round;
      return (b.completedSeq || 0) - (a.completedSeq || 0);
    });

  const handleStartEdit = (m: DuelMatch) => {
    setEditingMatchId(m.id);
    setEditS1(m.score1 !== null ? String(m.score1) : '');
    setEditS2(m.score2 !== null ? String(m.score2) : '');
  };

  const handleSaveEdit = async (matchId: string) => {
    const s1 = Number.parseInt(editS1.trim(), 10);
    const s2 = Number.parseInt(editS2.trim(), 10);
    if (Number.isNaN(s1) || Number.isNaN(s2) || s1 < 0 || s2 < 0 || s1 > 99 || s2 > 99) {
      pushToast('请输入 0~99 的整数比分', 'warn');
      return;
    }
    if (s1 === s2) {
      pushToast('单挑比分不能为平局', 'warn');
      return;
    }
    const res = await sendAction('duel:editResult', { matchId, score1: s1, score2: s2 });
    if (res.ok) {
      setEditingMatchId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Paused Matches (only visible when host manually paused matches) */}
      {queuedMatches.length > 0 ? (
        <div className="esports-panel rounded-none overflow-hidden">
          <div className="flex items-center justify-between border-b border-line bg-surface px-4 py-3">
            <div className="flex items-center gap-2">
              <Clock size={15} weight="bold" className="text-team-a" />
              <h3 className="font-display text-sm font-bold text-heading">
                第 {currentRound} 轮暂停对局 ({queuedMatches.length})
              </h3>
            </div>
            <span className="font-mono-num text-[10px] text-body">
              可随时恢复同步进行
            </span>
          </div>

          <div className="p-3.5 space-y-2">
            {queuedMatches.map((m, idx) => {
              const p1 = participantById.get(m.p1Id);
              const p2 = m.p2Id ? participantById.get(m.p2Id) : null;
              const hasConflict =
                busyPlayerIds.has(m.p1Id) || (m.p2Id ? busyPlayerIds.has(m.p2Id) : false);
              return (
                <div
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-none border border-line bg-inset px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono-num text-[10px] font-bold text-muted">
                      #{idx + 1}
                    </span>
                    <span className="font-bold text-heading truncate">
                      {p1?.name || m.p1Id} vs {p2?.name || m.p2Id}
                    </span>
                    {hasConflict ? (
                      <span className="font-mono-num rounded bg-warning/15 px-1.5 py-0.2 text-[10px] text-heading">
                        选手占用中
                      </span>
                    ) : null}
                  </div>

                  {isHost && openStageNums.length > 0 && !hasConflict && !completed ? (
                    <div className="flex items-center gap-1">
                      {openStageNums.slice(0, 3).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            void sendAction('duel:assignStage', { matchId: m.id, stage: st })
                          }
                          className="inline-flex items-center gap-1 rounded border border-accent/45 bg-accent/12 px-2 py-0.5 text-[10px] font-bold text-heading hover:bg-accent hover:text-ink cursor-pointer"
                        >
                          <Play size={10} weight="fill" />
                          <span>恢复 {st} 号台</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Completed / Bye Matches */}
      <div className="esports-panel rounded-none overflow-hidden">
        <div className="flex items-center justify-between border-b border-line bg-surface px-4 py-3">
          <div className="flex items-center gap-2">
            <ListChecks size={15} weight="bold" className="text-positive" />
            <h3 className="font-display text-sm font-bold text-heading">
              已完赛记录与排位分变动 ({settledMatches.length})
            </h3>
          </div>
          <span className="font-mono-num text-[10px] text-body">
            支持房主随时改分/撤销
          </span>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-3.5 space-y-2">
          {settledMatches.length === 0 ? (
            <div className="rounded-none border border-dashed border-line py-6 text-center text-xs text-muted">
              尚未产生已完赛对局，打完首场后将在此展示战果与排位分涨跌
            </div>
          ) : (
            settledMatches.map((m) => {
              const p1 = participantById.get(m.p1Id);
              const p2 = m.p2Id ? participantById.get(m.p2Id) : null;
              const isEditing = editingMatchId === m.id;
              const p1Won = m.winnerId === m.p1Id;

              if (m.status === 'bye') {
                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between rounded-none border border-line bg-inset px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num rounded bg-wash/8 px-1.5 py-0.5 text-[10px] font-bold text-body">
                        R{m.round} · BYE
                      </span>
                      <span className="font-bold text-heading">{p1?.name || m.p1Id}</span>
                      <span className="text-body">本轮奇数轮空胜出</span>
                    </div>
                    <span className="font-mono-num text-[10px] font-bold text-positive">
                      +1胜 · +0分
                    </span>
                  </div>
                );
              }

              return (
                <div
                  key={m.id}
                  className="rounded-none border border-line bg-inset px-3 py-2.5 text-xs space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className="font-mono-num rounded bg-wash/8 px-1.5 py-0.5 text-[10px] font-bold text-body">
                        R{m.round}
                        {m.stage ? ` · T${m.stage}` : ''}
                      </span>
                      <span className={p1Won ? 'font-bold text-positive' : 'text-body'}>
                        {p1?.name || m.p1Id}
                      </span>
                      {m.forfeit ? (
                        <span className="font-mono-num rounded bg-warning/18 px-1.5 py-0.5 text-[10px] font-bold text-heading">
                          FF ({p1Won ? '左胜' : '右胜'})
                        </span>
                      ) : (
                        <span className="font-mono-num rounded bg-black/50 px-2 py-0.5 font-bold text-heading">
                          {m.score1} : {m.score2}
                        </span>
                      )}
                      <span className={!p1Won ? 'font-bold text-positive' : 'text-body'}>
                        {p2?.name || m.p2Id}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono-num rounded bg-wash/15 px-1.5 py-0.5 text-[10px] font-bold text-positive">
                        ±{m.ratingDelta}分
                        {m.marginMultiplier ? ` (×${m.marginMultiplier.toFixed(2)})` : ''}
                      </span>

                      {isHost ? (
                        <>
                          <button
                            type="button"
                            title="修改本场比分"
                            onClick={() => handleStartEdit(m)}
                            className="rounded border border-line bg-wash/5 p-1 text-body hover:bg-wash/12 hover:text-heading cursor-pointer"
                          >
                            <PencilSimple size={12} weight="bold" />
                          </button>
                          {m.round === currentRound ? (
                            <button
                              type="button"
                              title="撤销赛果并退回本轮重新打"
                              onClick={() =>
                                void sendAction('duel:revertMatch', { matchId: m.id })
                              }
                              className="rounded border border-warning/35 bg-warning/12 p-1 text-heading hover:bg-warning hover:text-ink cursor-pointer"
                            >
                              <ArrowCounterClockwise size={12} weight="bold" />
                            </button>
                          ) : null}
                        </>
                      ) : null}
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="flex items-center gap-2 border-t border-line pt-2">
                      <span className="text-[11px] text-body">改判比分：</span>
                      <input
                        type="number"
                        min={0}
                        max={99}
                        value={editS1}
                        onChange={(e) => setEditS1(e.target.value)}
                        aria-label="修改左侧选手比分"
                        className="font-mono-num w-14 rounded border border-line bg-surface px-1.5 py-1 text-center text-xs font-bold text-heading outline-none focus:border-accent"
                      />
                      <span className="text-muted">:</span>
                      <input
                        type="number"
                        min={0}
                        max={99}
                        value={editS2}
                        onChange={(e) => setEditS2(e.target.value)}
                        aria-label="修改右侧选手比分"
                        className="font-mono-num w-14 rounded border border-line bg-surface px-1.5 py-1 text-center text-xs font-bold text-heading outline-none focus:border-accent"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSaveEdit(m.id)}
                        className="inline-flex items-center gap-1 rounded bg-positive px-2 py-1 text-[11px] font-bold text-ink hover:bg-positive cursor-pointer"
                      >
                        <Check size={12} weight="bold" />
                        <span>保存重算</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingMatchId(null)}
                        className="rounded border border-line bg-wash/5 p-1 text-body hover:bg-wash/12 cursor-pointer"
                      >
                        <X size={12} weight="bold" />
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
