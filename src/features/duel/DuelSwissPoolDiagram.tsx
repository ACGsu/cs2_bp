import { useState } from 'react';
import {
  ArrowRight,
  Crosshair,
  GitBranch,
  Play,
  SlidersHorizontal,
  Sparkle,
  X
} from '@phosphor-icons/react';
import { useMatchStore } from '../../store/useMatchStore';
import type {
  DuelMatch,
  DuelParticipant,
  DuelPoolTone,
  DuelStanding,
  DuelState
} from '../../types/match';

interface DuelSwissPoolDiagramProps {
  duel: DuelState;
  myPlayerId: string | null;
  isHost?: boolean;
  openStageNums?: number[];
  busyPlayerIds?: Set<string>;
  trackedPlayerId?: string;
  onTrackPlayer?: (playerId: string) => void;
  onFocusStage?: (stageNum: number) => void;
  onFocusMatch?: (matchId: string) => void;
}

const BUCKET_TONE_STYLE: Record<DuelPoolTone, { border: string; badge: string }> = {
  high: {
    border: 'border-line-strong bg-wash/[0.04]',
    badge: 'bg-wash/20 text-positive border-line-strong'
  },
  neutral: {
    border: 'border-line-strong bg-wash/[0.04]',
    badge: 'bg-wash/20 text-team-a border-line-strong'
  },
  mixed: {
    border: 'border-dashed border-warning/45 bg-warning/[0.05]',
    badge: 'bg-warning/20 text-heading border-warning/45'
  },
  low: {
    border: 'border-warning/30 bg-warning/[0.04]',
    badge: 'bg-warning/20 text-heading border-warning/40'
  }
};

export function DuelSwissPoolDiagram({
  duel,
  myPlayerId,
  isHost = false,
  openStageNums = [],
  busyPlayerIds = new Set(),
  trackedPlayerId: controlledTrackedPlayerId,
  onTrackPlayer,
  onFocusStage,
  onFocusMatch
}: DuelSwissPoolDiagramProps) {
  const sendAction = useMatchStore((s) => s.sendAction);

  const [roundFilter, setRoundFilter] = useState<'all' | number>('all');
  const [internalTrackedPlayerId, setInternalTrackedPlayerId] = useState<string>('');
  const [expandedMatchId, setExpandedMatchId] = useState<string | null>(null);

  const trackedPlayerId =
    controlledTrackedPlayerId !== undefined ? controlledTrackedPlayerId : internalTrackedPlayerId;
  const setTrackedPlayerId = (next: string) => {
    if (onTrackPlayer) {
      if (next !== trackedPlayerId) {
        onTrackPlayer(next || trackedPlayerId);
      }
      return;
    }
    setInternalTrackedPlayerId(next);
  };

  const participantById = new Map<string, DuelParticipant>(
    duel.participants.map((p) => [p.playerId, p])
  );
  const standingById = new Map<string, DuelStanding>(
    duel.standings.map((s) => [s.playerId, s])
  );
  const matchById = new Map<string, DuelMatch>(duel.matches.map((m) => [m.id, m]));

  const rounds = duel.swissPools?.rounds || [];
  const currentBuckets = duel.swissPools?.currentBuckets || [];
  const visibleRounds =
    roundFilter === 'all' ? rounds : rounds.filter((r) => r.round === roundFilter);

  const trackedStanding = trackedPlayerId ? standingById.get(trackedPlayerId) || null : null;
  const trackedParticipant = trackedPlayerId
    ? participantById.get(trackedPlayerId) || null
    : null;

  const trackedTrajectory = trackedPlayerId
    ? rounds
        .map((r) => {
          const m = duel.matches.find(
            (item) =>
              item.round === r.round &&
              (item.p1Id === trackedPlayerId || item.p2Id === trackedPlayerId)
          );
          if (!m) return null;
          const isP1 = m.p1Id === trackedPlayerId;
          const oppId = isP1 ? m.p2Id : m.p1Id;
          const oppName = oppId ? participantById.get(oppId)?.name || oppId : null;
          let resultLabel = '已暂停';
          let toneClass = 'border-line bg-wash/5 text-body';
          if (m.status === 'bye') {
            resultLabel = 'BYE 轮空 (+1胜)';
            toneClass = 'border-line-strong bg-wash/12 text-positive';
          } else if (m.status === 'live') {
            resultLabel = `STAGE ${m.stage ?? '-'} 进行中`;
            toneClass = 'border-accent/55 bg-accent/16 text-heading';
          } else if (m.status === 'pending_confirm') {
            resultLabel = `STAGE ${m.stage ?? '-'} 待确认`;
            toneClass = 'border-warning/50 bg-warning/15 text-heading';
          } else if (m.status === 'completed') {
            const won = m.winnerId === trackedPlayerId;
            const myScore = isP1 ? m.score1 : m.score2;
            const oppScore = isP1 ? m.score2 : m.score1;
            const scoreStr = m.forfeit ? 'FF' : `${myScore}:${oppScore}`;
            resultLabel = won
              ? `胜 ${oppName || ''} (${scoreStr}, +${m.ratingDelta})`
              : `负 ${oppName || ''} (${scoreStr}, -${m.ratingDelta})`;
            toneClass = won
              ? 'border-line-strong bg-wash/14 text-positive'
              : 'border-warning/40 bg-warning/12 text-heading';
          }
          return {
            round: r.round,
            poolKey: m.poolKey,
            oppName,
            resultLabel,
            toneClass
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x))
    : [];

  const toggleTrackPlayer = (playerId: string) => {
    if (onTrackPlayer) {
      onTrackPlayer(playerId);
      return;
    }
    setInternalTrackedPlayerId((prev) => (prev === playerId ? '' : playerId));
  };

  if (!duel.started || rounds.length === 0) return null;

  return (
    <div
      className="esports-panel rounded-none overflow-hidden"
      data-testid="swiss-pool-diagram"
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <GitBranch size={16} weight="bold" className="text-heading" />
          <h3 className="font-display text-sm font-bold tracking-wide text-heading">
            SWISS POOLS // 瑞士轮实时战绩池图
          </h3>
          <span className="font-mono-num rounded border border-line bg-wash/5 px-2 py-0.5 text-[10px] text-body">
            点击任意选手姓名高亮晋级路线
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Round Filter Pills */}
          <div
            className="inline-flex items-center rounded-none border border-line bg-inset p-0.5"
            role="group"
            aria-label="瑞士轮轮次筛选"
          >
            <button
              type="button"
              onClick={() => setRoundFilter('all')}
              className={`font-mono-num rounded-none px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                roundFilter === 'all'
                  ? 'bg-accent text-ink'
                  : 'text-body hover:text-heading'
              }`}
            >
              全部轮次
            </button>
            {rounds.map((r) => (
              <button
                key={r.round}
                type="button"
                onClick={() => setRoundFilter(r.round)}
                className={`font-mono-num rounded-none px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                  roundFilter === r.round
                    ? 'bg-accent text-ink'
                    : 'text-body hover:text-heading'
                }`}
              >
                第 {r.round} 轮
              </button>
            ))}
          </div>

          {/* Player Tracker Select */}
          <div className="flex items-center gap-1.5">
            <select
              aria-label="追踪选手瑞士轮路线"
              value={trackedPlayerId}
              onChange={(e) => setTrackedPlayerId(e.target.value)}
              className="rounded-none border border-line bg-inset px-2.5 py-1.5 text-xs text-heading outline-none focus:border-accent"
            >
              <option value="">追踪选手路线...</option>
              {duel.standings.map((st) => (
                <option key={st.playerId} value={st.playerId}>
                  #{st.rank} {st.name} ({st.wins}-{st.losses})
                </option>
              ))}
            </select>

            {trackedPlayerId ? (
              <button
                type="button"
                onClick={() => setTrackedPlayerId('')}
                className="inline-flex items-center gap-1 rounded-none border border-line bg-wash/5 px-2 py-1.5 text-[11px] text-body hover:bg-wash/12 hover:text-heading cursor-pointer"
              >
                <X size={12} weight="bold" />
                <span>清除</span>
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Current Live Record Buckets Summary */}
      <div className="border-b border-line bg-inset px-4 py-3 sm:px-5 space-y-2">
        <div className="font-mono-num flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-body">
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal size={11} />
            <span>当前全员实时战绩分桶（点击名牌追踪）</span>
          </span>
          <span>共 {duel.participants.length} 人</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {currentBuckets.map((b) => {
            const style = BUCKET_TONE_STYLE[b.tone] || BUCKET_TONE_STYLE.neutral;
            return (
              <div
                key={b.key}
                className={`rounded-none border px-2.5 py-1.5 space-y-1.5 ${style.border}`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className={`font-mono-num rounded border px-1.5 py-0.2 text-[10px] font-bold ${style.badge}`}
                  >
                    {b.key} 池
                  </span>
                  <span className="font-mono-num text-[10px] text-body">
                    {b.playerIds.length} 人
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {b.playerIds.map((pid) => {
                    const st = standingById.get(pid);
                    if (!st) return null;
                    const isTracked = trackedPlayerId === pid;
                    const isMe = myPlayerId === pid;
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => toggleTrackPlayer(pid)}
                        className={`font-mono-num inline-flex items-center gap-1 rounded-none border px-2 py-0.5 text-[11px] font-semibold transition cursor-pointer ${
                          isTracked
                            ? 'border-accent bg-accent text-ink shadow-none'
                            : isMe
                            ? 'border-line-strong bg-wash/15 text-team-a hover:border-accent'
                            : 'border-line bg-inset text-heading hover:border-line'
                        }`}
                      >
                        <span className="truncate max-w-[100px]">{st.name}</span>
                        <span className="text-[10px] opacity-80">{st.rating}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tracked Player Progression Timeline */}
      {trackedStanding && trackedParticipant ? (
        <div
          className="border-b border-accent/35 bg-accent/[0.08] px-4 py-3 sm:px-5 space-y-2"
          data-testid="swiss-tracked-timeline"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <Sparkle size={14} weight="fill" className="text-heading" />
              <span className="font-display font-bold text-heading">
                {trackedStanding.name} 晋级路线时间轴
              </span>
              <span className="font-mono-num rounded border border-line bg-black/30 px-2 py-0.5 text-[10px] text-body">
                5E 种子 #{trackedParticipant.seedRank} ({trackedParticipant.seedElo})
              </span>
              <span className="font-mono-num rounded border border-line-strong bg-wash/15 px-2 py-0.5 text-[10px] font-bold text-positive">
                当前 {trackedStanding.wins}-{trackedStanding.losses} · 排位分 {trackedStanding.rating}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            {trackedTrajectory.map((step, idx) => (
              <div key={step.round} className="flex items-center gap-1.5">
                {idx > 0 ? <ArrowRight size={12} className="text-muted" /> : null}
                <div className={`rounded-none border px-2.5 py-1 ${step.toneClass}`}>
                  <span className="font-mono-num font-bold mr-1">
                    R{step.round} [{step.poolKey}池]
                  </span>
                  <span>{step.resultLabel}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Main Swiss Pool Matrix */}
      <div className="overflow-x-auto p-4 sm:p-5">
        <div
          className={`grid gap-4 ${
            visibleRounds.length === 1
              ? 'grid-cols-1'
              : visibleRounds.length === 2
              ? 'grid-cols-1 lg:grid-cols-2'
              : 'grid-cols-1 lg:grid-cols-3'
          }`}
        >
          {visibleRounds.map((roundPool) => {
            const roundTotal = roundPool.buckets.reduce((sum, b) => sum + b.matchIds.length, 0);
            const roundDone = roundPool.buckets.reduce(
              (sum, b) =>
                sum +
                b.matchIds.filter((id) => {
                  const mm = matchById.get(id);
                  return mm && (mm.status === 'completed' || mm.status === 'bye');
                }).length,
              0
            );

            return (
              <div
                key={roundPool.round}
                className="rounded-none border border-line bg-inset p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num rounded bg-accent/20 px-2 py-0.5 text-[11px] font-bold text-heading">
                      ROUND {roundPool.round}
                    </span>
                    <span className="text-xs font-bold text-heading">第 {roundPool.round} 轮</span>
                  </div>
                  <span className="font-mono-num text-[11px] text-body">
                    {roundDone}/{roundTotal} 场完赛
                  </span>
                </div>

                <div className="space-y-3">
                  {roundPool.buckets.map((bucket) => {
                    const toneStyle =
                      BUCKET_TONE_STYLE[bucket.tone] || BUCKET_TONE_STYLE.neutral;
                    return (
                      <div
                        key={bucket.key}
                        className={`rounded-none border p-2.5 space-y-2 ${toneStyle.border}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`font-mono-num rounded border px-2 py-0.5 text-[10px] font-bold ${toneStyle.badge}`}
                          >
                            {bucket.label}
                          </span>
                          <span className="font-mono-num text-[10px] text-body">
                            {bucket.matchIds.length} 场
                          </span>
                        </div>

                        <div className="space-y-2">
                          {bucket.matchIds.map((mid) => {
                            const m = matchById.get(mid);
                            if (!m) return null;
                            const p1 = participantById.get(m.p1Id);
                            const p2 = m.p2Id ? participantById.get(m.p2Id) : null;

                            const hitsTracked =
                              !trackedPlayerId ||
                              m.p1Id === trackedPlayerId ||
                              m.p2Id === trackedPlayerId;
                            const isExpanded = expandedMatchId === m.id;
                            const p1Won = m.winnerId === m.p1Id;
                            const p2Won = Boolean(m.p2Id && m.winnerId === m.p2Id);

                            const p1Busy = busyPlayerIds.has(m.p1Id);
                            const p2Busy = m.p2Id ? busyPlayerIds.has(m.p2Id) : false;
                            const canQuickAssign =
                              isHost &&
                              m.round === duel.currentRound &&
                              m.status === 'queued' &&
                              !duel.completed &&
                              openStageNums.length > 0 &&
                              !p1Busy &&
                              !p2Busy;

                            return (
                              <div
                                key={m.id}
                                className={`rounded-none border transition ${
                                  trackedPlayerId && hitsTracked
                                    ? 'border-accent bg-elevated shadow-none'
                                    : m.status === 'live' || m.status === 'pending_confirm'
                                    ? 'border-line-strong bg-surface'
                                    : 'border-line bg-surface'
                                } ${trackedPlayerId && !hitsTracked ? 'opacity-40' : ''}`}
                              >
                                <div className="flex items-center justify-between gap-2 px-2.5 py-2 text-xs">
                                  <div className="flex min-w-0 flex-1 items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => toggleTrackPlayer(m.p1Id)}
                                      className={`truncate rounded px-1 py-0.5 text-left transition cursor-pointer ${
                                        trackedPlayerId === m.p1Id
                                          ? 'bg-accent font-bold text-ink'
                                          : p1Won
                                          ? 'font-bold text-positive hover:bg-wash/10'
                                          : 'text-heading hover:bg-wash/10'
                                      }`}
                                    >
                                      {p1?.name || m.p1Id}
                                    </button>

                                    {m.status === 'bye' ? (
                                      <span className="font-mono-num rounded bg-wash/15 px-1.5 py-0.5 text-[10px] font-bold text-positive">
                                        BYE 轮空
                                      </span>
                                    ) : (
                                      <>
                                        <span className="font-mono-num shrink-0 rounded bg-black/50 px-1.5 py-0.5 text-[11px] font-bold text-heading">
                                          {m.status === 'completed'
                                            ? m.forfeit
                                              ? 'FF'
                                              : `${m.score1}:${m.score2}`
                                            : 'vs'}
                                        </span>
                                        {m.p2Id ? (
                                          <button
                                            type="button"
                                            onClick={() => toggleTrackPlayer(m.p2Id!)}
                                            className={`truncate rounded px-1 py-0.5 text-left transition cursor-pointer ${
                                              trackedPlayerId === m.p2Id
                                                ? 'bg-accent font-bold text-ink'
                                                : p2Won
                                                ? 'font-bold text-positive hover:bg-wash/10'
                                                : 'text-heading hover:bg-wash/10'
                                            }`}
                                          >
                                            {p2?.name || m.p2Id}
                                          </button>
                                        ) : null}
                                      </>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-1.5 shrink-0">
                                    {m.status === 'live' ? (
                                      <span className="font-mono-num rounded bg-accent/20 px-1.5 py-0.5 text-[10px] font-bold text-heading">
                                        T{m.stage} LIVE
                                      </span>
                                    ) : m.status === 'pending_confirm' ? (
                                      <span className="font-mono-num rounded bg-warning/20 px-1.5 py-0.5 text-[10px] font-bold text-heading">
                                        T{m.stage} 待确认
                                      </span>
                                    ) : m.status === 'queued' ? (
                                      <span className="font-mono-num rounded bg-wash/8 px-1.5 py-0.5 text-[10px] text-body">
                                        暂停
                                      </span>
                                    ) : m.status === 'completed' ? (
                                      <span className="font-mono-num rounded bg-wash/15 px-1.5 py-0.5 text-[10px] font-bold text-positive">
                                        ±{m.ratingDelta}
                                      </span>
                                    ) : null}

                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedMatchId((prev) => (prev === m.id ? null : m.id))
                                      }
                                      className="rounded border border-line bg-wash/5 px-1.5 py-0.5 text-[10px] text-body hover:bg-wash/12 hover:text-heading cursor-pointer"
                                    >
                                      {isExpanded ? '收起' : '详情'}
                                    </button>
                                  </div>
                                </div>

                                {isExpanded ? (
                                  <div className="border-t border-line bg-black/25 px-2.5 py-2 text-[11px] space-y-2">
                                    <div className="font-mono-num flex flex-wrap items-center justify-between gap-2 text-body">
                                      <span>
                                        战绩池：{m.poolKey} ·{' '}
                                        {p1 ? `种子#${p1.seedRank}(5E ${p1.seedElo})` : ''}
                                        {p2 ? ` vs 种子#${p2.seedRank}(5E ${p2.seedElo})` : ''}
                                      </span>
                                      {m.status === 'completed' && m.marginMultiplier ? (
                                        <span className="text-positive">
                                          赛前单挑分 {m.p1RatingBefore ?? '-'} vs{' '}
                                          {m.p2RatingBefore ?? '-'} · 分差×
                                          {m.marginMultiplier.toFixed(2)}
                                        </span>
                                      ) : null}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {m.round === duel.currentRound && onFocusMatch ? (
                                        <button
                                          type="button"
                                          onClick={() => onFocusMatch(m.id)}
                                          className="inline-flex items-center gap-1 rounded border border-accent/50 bg-accent/18 px-2 py-0.5 text-[10px] font-bold text-heading hover:bg-accent hover:text-ink cursor-pointer"
                                        >
                                          <Crosshair size={11} weight="bold" />
                                          <span>
                                            {(m.status === 'live' || m.status === 'pending_confirm') &&
                                            m.stage
                                              ? `定位至 STAGE ${m.stage}`
                                              : '定位至本场卡片'}
                                          </span>
                                        </button>
                                      ) : (m.status === 'live' || m.status === 'pending_confirm') &&
                                        m.stage &&
                                        onFocusStage ? (
                                        <button
                                          type="button"
                                          onClick={() => onFocusStage(m.stage!)}
                                          className="inline-flex items-center gap-1 rounded border border-accent/50 bg-accent/18 px-2 py-0.5 text-[10px] font-bold text-heading hover:bg-accent hover:text-ink cursor-pointer"
                                        >
                                          <Crosshair size={11} weight="bold" />
                                          <span>定位至 STAGE {m.stage}</span>
                                        </button>
                                      ) : null}

                                      {canQuickAssign ? (
                                        openStageNums.map((st) => (
                                          <button
                                            key={st}
                                            type="button"
                                            onClick={() =>
                                              void sendAction('duel:assignStage', {
                                                matchId: m.id,
                                                stage: st
                                              })
                                            }
                                            className="inline-flex items-center gap-1 rounded border border-line-strong bg-wash/15 px-2 py-0.5 text-[10px] font-bold text-heading hover:bg-positive hover:text-ink cursor-pointer"
                                          >
                                            <Play size={10} weight="fill" />
                                            <span>派上 STAGE {st}</span>
                                          </button>
                                        ))
                                      ) : null}
                                    </div>
                                  </div>
                                ) : null}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
