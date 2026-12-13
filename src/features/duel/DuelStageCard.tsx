import { useEffect, useState } from 'react';
import {
  ArrowCounterClockwise,
  Check,
  CheckCircle,
  Coffee,
  Fire,
  Flag,
  Pause,
  PencilSimple,
  Play,
  ShieldWarning,
  Sparkle,
  WarningCircle,
  X,
  XCircle
} from '@phosphor-icons/react';
import { Avatar } from '../../components/common/Avatar';
import { StatusDot } from '../../components/common/StatusDot';
import { DUEL_START_RATING, estimateDuelRatingDelta } from '../../constants/game';
import { useMatchStore } from '../../store/useMatchStore';
import type {
  DuelMatch,
  DuelParticipant,
  DuelPoolTone,
  DuelStanding,
  PublicRoomState
} from '../../types/match';

interface DuelStageCardProps {
  stageNum: number;
  state: PublicRoomState;
  match: DuelMatch;
  openStageNums: number[];
  standingById: Map<string, DuelStanding>;
  participantById: Map<string, DuelParticipant>;
  myPlayerId: string | null;
  userId: string | null;
  isHost: boolean;
  highlighted?: boolean;
  dimmed?: boolean;
  trackedPlayerId?: string;
  onTrackPlayer?: (playerId: string) => void;
  layoutMode?: 'grid' | 'row';
}

const POOL_BADGE_STYLE: Record<DuelPoolTone, string> = {
  high: 'border-line-strong bg-wash/15 text-positive',
  neutral: 'border-line-strong bg-wash/12 text-team-a',
  mixed: 'border-dashed border-warning/45 bg-warning/15 text-heading',
  low: 'border-warning/35 bg-warning/12 text-heading'
};

export function DuelStageCard({
  stageNum,
  state,
  match,
  openStageNums,
  standingById,
  participantById,
  myPlayerId,
  userId,
  isHost,
  highlighted = false,
  dimmed = false,
  trackedPlayerId = '',
  onTrackPlayer,
  layoutMode = 'grid'
}: DuelStageCardProps) {
  const sendAction = useMatchStore((s) => s.sendAction);
  const pushToast = useMatchStore((s) => s.pushToast);

  const [score1Draft, setScore1Draft] = useState('');
  const [score2Draft, setScore2Draft] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [editingResult, setEditingResult] = useState(false);
  const [editS1, setEditS1] = useState('');
  const [editS2, setEditS2] = useState('');

  const duel = state.duel;
  const frozen = Boolean(state.adminControl?.frozen);
  const rowWidthClass = layoutMode === 'row' ? 'w-[320px] sm:w-[350px] shrink-0 snap-start' : '';

  useEffect(() => {
    if (match.pendingReport) {
      setScore1Draft(String(match.pendingReport.score1));
      setScore2Draft(String(match.pendingReport.score2));
    } else {
      setScore1Draft('');
      setScore2Draft('');
    }
    setEditingResult(false);
  }, [match.id, match.status, match.pendingReport?.reportedAt]);

  const p1 = participantById.get(match.p1Id);
  const p2 = match.p2Id ? participantById.get(match.p2Id) : null;
  const s1 = standingById.get(match.p1Id);
  const s2 = match.p2Id ? standingById.get(match.p2Id) : null;

  const r1 = s1?.rating ?? p1?.startRating ?? duel.config.startRating ?? DUEL_START_RATING;
  const r2 = s2?.rating ?? p2?.startRating ?? duel.config.startRating ?? DUEL_START_RATING;
  const preR1 = match.p1RatingBefore ?? r1;
  const preR2 = match.p2RatingBefore ?? r2;
  const expP1Pct = Math.round(100 / (1 + Math.pow(10, (preR2 - preR1) / 400)));

  const poolBadgeClass = POOL_BADGE_STYLE[match.poolTone] || POOL_BADGE_STYLE.neutral;
  const poolLabel = match.crossPool ? `${match.poolKey || '0-0'} 跨池` : `${match.poolKey || '0-0'} 池`;

  const p1Tracked = Boolean(trackedPlayerId && trackedPlayerId === match.p1Id);
  const p2Tracked = Boolean(trackedPlayerId && match.p2Id && trackedPlayerId === match.p2Id);
  const hasTrackedHit = p1Tracked || p2Tracked;

  // 轮空对局卡片
  if (match.status === 'bye') {
    const isMyBye = Boolean(myPlayerId && myPlayerId === match.p1Id);
    return (
      <div
        id={`duel-match-${match.id}`}
        data-testid="duel-match-card"
        data-match-status={match.status}
        data-stage=""
        className={`esports-panel rounded-none overflow-hidden flex flex-col justify-between border transition ${rowWidthClass} ${
          highlighted
            ? 'border-line-strong shadow-none'
            : hasTrackedHit
            ? 'border-accent shadow-none'
            : isMyBye
            ? 'border-line-strong bg-wash/[0.04]'
            : 'border-line'
        } ${dimmed ? 'opacity-45' : ''}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="font-mono-num rounded border border-line-strong bg-wash/20 px-2 py-0.5 text-[11px] font-bold text-positive">
              BYE 轮空
            </span>
            <span className="font-mono-num text-[11px] font-semibold text-body">
              R{match.round}
            </span>
            <span className={`font-mono-num rounded border px-1.5 py-0.5 text-[10px] ${poolBadgeClass}`}>
              {poolLabel}
            </span>
          </div>
          <span className="font-mono-num text-[10px] font-semibold text-positive">
            自动胜出 +1 胜
          </span>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-5 text-center">
          <div className="flex items-center gap-2">
            <StatusDot status={p1?.online ? 'online' : 'offline'} />
            <Avatar name={p1?.name || '?'} color={p1?.color} avatarUrl={p1?.avatarUrl} size="md" />
          </div>
          <button
            type="button"
            onClick={() => onTrackPlayer?.(match.p1Id)}
            className={`font-display rounded-none px-2.5 py-0.5 text-sm font-bold transition cursor-pointer ${
              p1Tracked
                ? 'bg-accent text-ink'
                : 'text-heading hover:bg-wash/10'
            }`}
          >
            {p1?.name || match.p1Id}
          </button>
          <div className="font-mono-num text-xs text-body">
            排位分 <strong className="text-team-a">{r1}</strong> · {s1?.wins ?? 0}W-{s1?.losses ?? 0}L
            {p1 ? ` · 种子 #${p1.seedRank}` : ''}
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-none border border-line-strong bg-wash/10 px-3 py-1.5 text-[11px] text-positive">
            <Coffee size={13} weight="fill" />
            <span>本轮奇数轮空自动获胜（+1 胜 · +0 排位分）</span>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-line bg-surface px-4 py-2 text-[10px] text-muted">
          <span>规则：{duel.config.ruleNote}</span>
          <span>不计入 Buchholz 对手分</span>
        </div>
      </div>
    );
  }

  const effectiveStage = match.stage ?? (stageNum > 0 ? stageNum : null);
  const amIPlayingHere = Boolean(myPlayerId && (myPlayerId === match.p1Id || myPlayerId === match.p2Id));
  const isLiveOrPending = match.status === 'live' || match.status === 'pending_confirm';
  const isCompleted = match.status === 'completed';
  const isPaused = match.status === 'queued';

  const canSelfReport = Boolean(
    amIPlayingHere && duel.config.allowPlayerReport && !frozen && !duel.completed
  );
  const canEnterScore = isLiveOrPending && (isHost || canSelfReport) && !duel.completed;
  const isPendingConfirm = match.status === 'pending_confirm' && Boolean(match.pendingReport);
  const iReportedPending = Boolean(
    isPendingConfirm && myPlayerId && match.pendingReport?.reportedByPlayerId === myPlayerId
  );
  const canOpponentConfirm = Boolean(
    isPendingConfirm && amIPlayingHere && !iReportedPending && !frozen && !duel.completed
  );

  const parsed1 = /^\d{1,2}$/.test(score1Draft.trim()) ? Number.parseInt(score1Draft.trim(), 10) : null;
  const parsed2 = /^\d{1,2}$/.test(score2Draft.trim()) ? Number.parseInt(score2Draft.trim(), 10) : null;
  const preview =
    parsed1 !== null && parsed2 !== null ? estimateDuelRatingDelta(r1, r2, parsed1, parsed2) : null;

  const handleSubmitScore = async () => {
    if (submitting || !canEnterScore) return;
    if (parsed1 === null || parsed2 === null) {
      pushToast('请输入 0~99 的整数比分', 'warn');
      return;
    }
    if (parsed1 === parsed2) {
      pushToast('单挑必须分出胜负，不能提交平局比分', 'warn');
      return;
    }
    setSubmitting(true);
    try {
      await sendAction('duel:submitScore', {
        matchId: match.id,
        score1: parsed1,
        score2: parsed2
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenEdit = () => {
    setEditS1(match.score1 !== null ? String(match.score1) : '');
    setEditS2(match.score2 !== null ? String(match.score2) : '');
    setEditingResult(true);
  };

  const handleSaveEdit = async () => {
    const s1Val = Number.parseInt(editS1.trim(), 10);
    const s2Val = Number.parseInt(editS2.trim(), 10);
    if (Number.isNaN(s1Val) || Number.isNaN(s2Val) || s1Val < 0 || s2Val < 0 || s1Val > 99 || s2Val > 99) {
      pushToast('请输入 0~99 的整数比分', 'warn');
      return;
    }
    if (s1Val === s2Val) {
      pushToast('单挑比分不能为平局', 'warn');
      return;
    }
    const res = await sendAction('duel:editResult', {
      matchId: match.id,
      score1: s1Val,
      score2: s2Val
    });
    if (res.ok) {
      setEditingResult(false);
    }
  };

  const handleResumeStage = async () => {
    const targetStage =
      (match.stage && openStageNums.includes(match.stage) ? match.stage : null) ||
      openStageNums[0] ||
      (stageNum > 0 ? stageNum : 1);
    await sendAction('duel:assignStage', { matchId: match.id, stage: targetStage });
  };

  const myBet = userId ? match.bets.find((b) => b.userId === userId) : null;
  const p1Votes = match.bets.filter((b) => b.pickPlayerId === match.p1Id).length;
  const p2Votes = match.bets.filter((b) => b.pickPlayerId === match.p2Id).length;
  const totalVotes = p1Votes + p2Votes;
  const p1Pct = totalVotes > 0 ? Math.round((p1Votes / totalVotes) * 100) : 50;
  const canBet = Boolean(userId && isLiveOrPending && !amIPlayingHere && !frozen && !duel.completed);

  const p1Won = isCompleted && match.winnerId === match.p1Id;
  const p2Won = isCompleted && Boolean(match.p2Id && match.winnerId === match.p2Id);

  return (
    <div
      id={`duel-match-${match.id}`}
      data-testid="duel-match-card"
      data-match-status={match.status}
      data-stage={effectiveStage ?? ''}
      className={`esports-panel rounded-none overflow-hidden flex flex-col justify-between border transition ${rowWidthClass} ${
        highlighted
          ? 'border-line-strong shadow-none'
          : hasTrackedHit
          ? 'border-accent shadow-none'
          : isCompleted
          ? 'border-line-strong bg-wash/[0.02]'
          : isPendingConfirm
          ? 'border-warning/60 shadow-none'
          : amIPlayingHere
          ? 'border-accent/75 shadow-none'
          : isPaused
          ? 'border-line/30 opacity-90'
          : 'border-line'
      } ${dimmed ? 'opacity-45' : ''}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`font-mono-num rounded px-2 py-0.5 text-[11px] font-bold ${
              isCompleted
                ? 'border border-line-strong bg-wash/18 text-positive'
                : effectiveStage === 1
                ? 'bg-accent text-ink'
                : 'border border-line bg-wash/8 text-heading'
            }`}
          >
            {effectiveStage ? `STAGE ${effectiveStage}` : '对局'}
          </span>
          <span className="font-mono-num text-[11px] font-semibold text-body">
            R{match.round}
          </span>
          <span className={`font-mono-num rounded border px-1.5 py-0.5 text-[10px] font-semibold ${poolBadgeClass}`}>
            {poolLabel}
          </span>
          {amIPlayingHere ? (
            <span className="font-mono-num inline-flex items-center gap-1 rounded bg-accent/20 px-1.5 py-0.5 text-[10px] font-bold text-heading">
              <Fire size={10} weight="fill" />
              你的对战
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          {match.status === 'live' ? (
            <span className="font-mono-num inline-flex items-center gap-1 rounded border border-line-strong bg-wash/12 px-2 py-0.5 text-[10px] font-bold text-positive">
              <StatusDot status="online" />
              <span>LIVE</span>
            </span>
          ) : isPendingConfirm ? (
            <span className="font-mono-num rounded border border-warning/45 bg-warning/18 px-2 py-0.5 text-[10px] font-bold text-heading">
              待确认
            </span>
          ) : isCompleted ? (
            <span className="font-mono-num rounded border border-line-strong bg-wash/15 px-2 py-0.5 text-[10px] font-bold text-positive">
              已完赛
            </span>
          ) : (
            <span className="font-mono-num rounded border border-line bg-wash/8 px-2 py-0.5 text-[10px] font-bold text-body">
              已暂停
            </span>
          )}

          {isHost && isLiveOrPending && !duel.completed ? (
            <button
              type="button"
              title="临时暂停本场对局"
              onClick={() => void sendAction('duel:unassignStage', { matchId: match.id })}
              className="inline-flex items-center gap-0.5 rounded border border-line bg-wash/5 px-1.5 py-0.5 text-[10px] font-semibold text-body hover:bg-wash/12 hover:text-heading cursor-pointer"
            >
              <Pause size={10} weight="bold" />
              <span>暂停</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Matchup Body */}
      <div className="p-3.5 space-y-3">
        {/* Players Row */}
        <div className="grid grid-cols-11 items-stretch gap-2">
          {/* P1 */}
          <div
            className={`col-span-5 rounded-none border p-2.5 text-center flex flex-col justify-between space-y-1 transition ${
              p1Tracked
                ? 'border-accent bg-accent/12'
                : p1Won
                ? 'border-line-strong bg-wash/10'
                : isCompleted
                ? 'border-line bg-wash/[0.02] opacity-75'
                : 'border-line-strong bg-wash/[0.05]'
            }`}
          >
            <div className="flex items-center justify-center gap-1.5">
              <StatusDot status={p1?.online ? 'online' : 'offline'} />
              <Avatar name={p1?.name || '?'} color={p1?.color} avatarUrl={p1?.avatarUrl} size="md" />
              {p1Won ? (
                <span className="font-mono-num rounded bg-positive px-1 py-0.2 text-[9px] font-extrabold text-ink">
                  WIN
                </span>
              ) : null}
            </div>
            <button
              type="button"
              title={onTrackPlayer ? `点击在瑞士轮池子图与赛场中追踪 ${p1?.name || ''}` : p1?.name}
              onClick={() => onTrackPlayer?.(match.p1Id)}
              className={`mx-auto max-w-full truncate rounded px-1.5 py-0.5 text-xs font-bold transition ${
                onTrackPlayer ? 'cursor-pointer hover:bg-wash/10' : 'cursor-default'
              } ${p1Tracked ? 'bg-accent text-ink' : 'text-heading'}`}
            >
              {p1?.name || match.p1Id}
            </button>
            <div className="font-mono-num flex items-center justify-center gap-1 text-[11px]">
              <span className={p1Won ? 'font-bold text-positive' : 'font-bold text-team-a'}>
                {r1}
              </span>
              <span className="text-muted">
                ({s1?.wins ?? 0}W-{s1?.losses ?? 0}L)
              </span>
            </div>
            {p1 ? (
              <div className="font-mono-num text-[10px] text-body">
                种子 #{p1.seedRank} · 5E {p1.seedElo}
              </div>
            ) : null}
          </div>

          {/* Center Score / VS */}
          <div className="col-span-1 flex flex-col items-center justify-center">
            {isCompleted ? (
              <div className="font-mono-num flex flex-col items-center justify-center gap-0.5 rounded-none border border-line-strong bg-black/50 px-1 py-1.5 text-center">
                {match.forfeit ? (
                  <span className="text-[10px] font-extrabold text-heading">FF</span>
                ) : (
                  <>
                    <span className={`text-xs font-extrabold ${p1Won ? 'text-positive' : 'text-body'}`}>
                      {match.score1}
                    </span>
                    <span className="text-[9px] text-muted">:</span>
                    <span className={`text-xs font-extrabold ${p2Won ? 'text-positive' : 'text-body'}`}>
                      {match.score2}
                    </span>
                  </>
                )}
              </div>
            ) : (
              <span className="font-display text-xs font-extrabold text-muted">VS</span>
            )}
          </div>

          {/* P2 */}
          <div
            className={`col-span-5 rounded-none border p-2.5 text-center flex flex-col justify-between space-y-1 transition ${
              p2Tracked
                ? 'border-accent bg-accent/12'
                : p2Won
                ? 'border-line-strong bg-wash/10'
                : isCompleted
                ? 'border-line bg-wash/[0.02] opacity-75'
                : 'border-warning/25 bg-warning/[0.05]'
            }`}
          >
            <div className="flex items-center justify-center gap-1.5">
              <StatusDot status={p2?.online ? 'online' : 'offline'} />
              <Avatar name={p2?.name || '?'} color={p2?.color} avatarUrl={p2?.avatarUrl} size="md" />
              {p2Won ? (
                <span className="font-mono-num rounded bg-positive px-1 py-0.2 text-[9px] font-extrabold text-ink">
                  WIN
                </span>
              ) : null}
            </div>
            {match.p2Id ? (
              <button
                type="button"
                title={onTrackPlayer ? `点击在瑞士轮池子图与赛场中追踪 ${p2?.name || ''}` : p2?.name}
                onClick={() => onTrackPlayer?.(match.p2Id!)}
                className={`mx-auto max-w-full truncate rounded px-1.5 py-0.5 text-xs font-bold transition ${
                  onTrackPlayer ? 'cursor-pointer hover:bg-wash/10' : 'cursor-default'
                } ${p2Tracked ? 'bg-accent text-ink' : 'text-heading'}`}
              >
                {p2?.name || match.p2Id}
              </button>
            ) : (
              <div className="truncate text-xs font-bold text-body">-</div>
            )}
            <div className="font-mono-num flex items-center justify-center gap-1 text-[11px]">
              <span className={p2Won ? 'font-bold text-positive' : 'font-bold text-heading'}>
                {r2}
              </span>
              <span className="text-muted">
                ({s2?.wins ?? 0}W-{s2?.losses ?? 0}L)
              </span>
            </div>
            {p2 ? (
              <div className="font-mono-num text-[10px] text-body">
                种子 #{p2.seedRank} · 5E {p2.seedElo}
              </div>
            ) : null}
          </div>
        </div>

        {/* Pre-Match Expected Winrate Bar */}
        <div className="rounded-none border border-line bg-inset/70 px-2.5 py-1.5 space-y-1">
          <div className="font-mono-num flex items-center justify-between text-[10px] text-body">
            <span className="text-team-a">{expP1Pct}%</span>
            <span>赛前单挑期望胜率 ({preR1} vs {preR2})</span>
            <span className="text-heading">{100 - expP1Pct}%</span>
          </div>
          <progress
            max={100}
            value={expP1Pct}
            aria-label={`对局 ${p1?.name || 'P1'} vs ${p2?.name || 'P2'} 赛前期望胜率`}
            className="elo-balance-progress block"
          />
        </div>

        {/* Pending Self-Report Banner */}
        {isPendingConfirm && match.pendingReport ? (
          <div className="rounded-none border border-warning/45 bg-warning/12 p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 font-bold text-heading">
                <WarningCircle size={14} weight="fill" className="text-heading shrink-0" />
                <span>
                  {match.pendingReport.reportedByName} 上报比分：
                  <strong className="font-mono-num ml-1 text-heading">
                    {match.pendingReport.score1} : {match.pendingReport.score2}
                  </strong>
                </span>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canOpponentConfirm || isHost ? (
                <button
                  type="button"
                  onClick={() => void sendAction('duel:confirmScore', { matchId: match.id })}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-none bg-positive px-2.5 py-1.5 text-[11px] font-bold text-ink hover:bg-positive cursor-pointer"
                >
                  <CheckCircle size={13} weight="fill" />
                  <span>{isHost ? '批准生效' : '同意确认'}</span>
                </button>
              ) : null}
              {amIPlayingHere || isHost ? (
                <button
                  type="button"
                  onClick={() => void sendAction('duel:disputeScore', { matchId: match.id })}
                  className="inline-flex items-center justify-center gap-1 rounded-none border border-warning/45 bg-warning/15 px-2.5 py-1.5 text-[11px] font-bold text-heading hover:bg-warning hover:text-ink cursor-pointer"
                >
                  <XCircle size={13} weight="bold" />
                  <span>{iReportedPending && !isHost ? '撤回重填' : '有异议'}</span>
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* State-specific Main Action Block */}
        {isCompleted ? (
          <div className="rounded-none border border-line-strong bg-wash/[0.06] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-mono-num flex items-center gap-2 text-xs">
                <span className="rounded bg-black/50 px-2 py-0.5 font-extrabold text-heading">
                  {match.forfeit ? 'FF 弃权胜' : `${match.score1} : ${match.score2}`}
                </span>
                <span className="font-bold text-positive">
                  {p1Won ? p1?.name : p2?.name} 胜
                </span>
              </div>
              <div className="font-mono-num flex items-center gap-1.5 text-[11px]">
                <span className="rounded bg-wash/20 px-1.5 py-0.5 font-bold text-positive">
                  ±{match.ratingDelta} 分
                </span>
                {match.marginMultiplier && !match.forfeit ? (
                  <span className="text-body">
                    倍率 ×{match.marginMultiplier.toFixed(2)}
                  </span>
                ) : null}
              </div>
            </div>

            {isHost ? (
              editingResult ? (
                <div className="flex flex-wrap items-center gap-2 border-t border-line pt-2">
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={editS1}
                    onChange={(e) => setEditS1(e.target.value)}
                    aria-label={`改判 ${p1?.name || 'P1'} 比分`}
                    className="font-mono-num w-14 rounded-none border border-line-strong bg-surface px-1.5 py-1 text-center text-xs font-bold text-heading outline-none focus:border-line-strong"
                  />
                  <span className="font-mono-num text-xs text-body">:</span>
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={editS2}
                    onChange={(e) => setEditS2(e.target.value)}
                    aria-label={`改判 ${p2?.name || 'P2'} 比分`}
                    className="font-mono-num w-14 rounded-none border border-warning/40 bg-surface px-1.5 py-1 text-center text-xs font-bold text-heading outline-none focus:border-warning"
                  />
                  <button
                    type="button"
                    onClick={() => void handleSaveEdit()}
                    className="inline-flex items-center gap-1 rounded-none bg-positive px-2.5 py-1 text-[11px] font-bold text-ink hover:bg-positive cursor-pointer"
                  >
                    <Check size={12} weight="bold" />
                    <span>保存重算</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingResult(false)}
                    className="inline-flex items-center gap-1 rounded-none border border-line bg-wash/5 px-2 py-1 text-[11px] text-body hover:bg-wash/12 cursor-pointer"
                  >
                    <X size={12} weight="bold" />
                    <span>取消</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2">
                  <span className="text-[10px] text-body">
                    {match.forfeitReason || '已计入瑞士轮实时排位榜'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleOpenEdit}
                      className="inline-flex items-center gap-1 rounded-none border border-line bg-wash/5 px-2 py-1 text-[10px] font-bold text-heading hover:bg-wash/15 cursor-pointer"
                    >
                      <PencilSimple size={11} weight="bold" />
                      <span>改分</span>
                    </button>
                    {match.round === duel.currentRound && !duel.completed ? (
                      <button
                        type="button"
                        onClick={() => void sendAction('duel:revertMatch', { matchId: match.id })}
                        className="inline-flex items-center gap-1 rounded-none border border-warning/35 bg-warning/12 px-2 py-1 text-[10px] font-bold text-heading hover:bg-warning hover:text-ink cursor-pointer"
                      >
                        <ArrowCounterClockwise size={11} weight="bold" />
                        <span>撤销重打</span>
                      </button>
                    ) : null}
                  </div>
                </div>
              )
            ) : null}
          </div>
        ) : isPaused ? (
          <div className="rounded-none border border-dashed border-line bg-inset p-3 text-center space-y-2">
            <div className="text-xs text-body">
              本场已由房主临时暂停，可随时恢复同步进行
            </div>
            {isHost && !duel.completed ? (
              <button
                type="button"
                onClick={() => void handleResumeStage()}
                className="inline-flex items-center gap-1.5 rounded-none bg-accent px-3 py-1.5 text-xs font-bold text-ink hover:bg-accent cursor-pointer"
              >
                <Play size={12} weight="fill" />
                <span>恢复开打</span>
              </button>
            ) : null}
          </div>
        ) : canEnterScore ? (
          <div className="rounded-none border border-line bg-inset p-3 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] text-body">
              <span>{isHost ? '房主/裁判直接录入赛果' : '选手自助提交赛果'}</span>
              <span className="font-mono-num text-[10px] text-muted">
                {duel.config.ruleNote}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={99}
                value={score1Draft}
                onChange={(e) => setScore1Draft(e.target.value)}
                aria-label={`${p1?.name || 'P1'} 比分`}
                placeholder="35"
                className="font-mono-num w-16 rounded-none border border-line-strong bg-surface px-2 py-1.5 text-center text-sm font-bold text-heading outline-none focus:border-line-strong"
              />
              <span className="font-mono-num text-sm font-bold text-muted">:</span>
              <input
                type="number"
                min={0}
                max={99}
                value={score2Draft}
                onChange={(e) => setScore2Draft(e.target.value)}
                aria-label={`${p2?.name || 'P2'} 比分`}
                placeholder="35"
                className="font-mono-num w-16 rounded-none border border-warning/35 bg-surface px-2 py-1.5 text-center text-sm font-bold text-heading outline-none focus:border-warning"
              />
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmitScore()}
                className="font-display flex-1 rounded-none bg-accent px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-accent  disabled:opacity-50 cursor-pointer"
              >
                {isHost ? '确认赛果' : '提交比分'}
              </button>
            </div>

            {preview ? (
              <div className="font-mono-num flex items-center justify-between rounded-none border border-line-strong bg-wash/8 px-2.5 py-1 text-[10px] text-positive">
                <span className="inline-flex items-center gap-1">
                  <Sparkle size={11} weight="fill" className="text-positive" />
                  <span>
                    胜者：{preview.winnerNum === 1 ? p1?.name : p2?.name} (+{preview.delta} 分)
                  </span>
                </span>
                <span>分差倍率 ×{preview.multiplier.toFixed(2)}</span>
              </div>
            ) : null}

            {isHost ? (
              <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
                <span className="inline-flex items-center gap-1 text-[10px] text-muted">
                  <Flag size={11} />
                  <span>弃权判负 (FF)：</span>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void sendAction('duel:forfeit', { matchId: match.id, winnerId: match.p1Id })
                    }
                    className="rounded border border-line-strong bg-wash/12 px-2 py-0.5 text-[10px] font-bold text-heading hover:bg-team-a hover:text-ink cursor-pointer"
                  >
                    判 {p1?.name} 胜
                  </button>
                  {match.p2Id ? (
                    <button
                      type="button"
                      onClick={() =>
                        void sendAction('duel:forfeit', { matchId: match.id, winnerId: match.p2Id })
                      }
                      className="rounded border border-warning/35 bg-warning/12 px-2 py-0.5 text-[10px] font-bold text-heading hover:bg-warning hover:text-ink cursor-pointer"
                    >
                      判 {p2?.name} 胜
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="rounded-none border border-line bg-inset px-3 py-2 text-center text-[11px] text-body">
            {frozen ? (
              <span className="inline-flex items-center gap-1 text-heading">
                <ShieldWarning size={13} />
                裁判已冻结流程，暂停选手报分
              </span>
            ) : duel.completed ? (
              '排位赛已封盘结榜'
            ) : (
              '比赛中 · 等待房主录入或选手提交比分'
            )}
          </div>
        )}

        {/* Stage Live Betting (Pick'Em) */}
        <div className="rounded-none border border-line bg-inset/70 px-3 py-2 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-body">
            <span>舞台实时押注（{totalVotes} 人支持）</span>
            <span className="font-mono-num">
              {p1Pct}% vs {100 - p1Pct}%
            </span>
          </div>
          <progress
            max={100}
            value={p1Pct}
            aria-label={`STAGE ${effectiveStage ?? '-'} 支持率`}
            className="elo-balance-progress block"
          />
          {canBet ? (
            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() =>
                  void sendAction('duel:bet', { matchId: match.id, pickPlayerId: match.p1Id })
                }
                className={`truncate rounded-none border px-2 py-1 text-[10px] font-bold transition cursor-pointer ${
                  myBet?.pickPlayerId === match.p1Id
                    ? 'border-line-strong bg-team-a text-ink'
                    : 'border-line bg-wash/5 text-heading hover:border-line-strong'
                }`}
              >
                押 {p1?.name} ({p1Votes})
              </button>
              {match.p2Id ? (
                <button
                  type="button"
                  onClick={() =>
                    void sendAction('duel:bet', { matchId: match.id, pickPlayerId: match.p2Id })
                  }
                  className={`truncate rounded-none border px-2 py-1 text-[10px] font-bold transition cursor-pointer ${
                    myBet?.pickPlayerId === match.p2Id
                      ? 'border-warning bg-warning text-ink'
                      : 'border-line bg-wash/5 text-heading hover:border-warning/50'
                  }`}
                >
                  押 {p2?.name} ({p2Votes})
                </button>
              ) : null}
            </div>
          ) : amIPlayingHere && isLiveOrPending ? (
            <div className="text-center text-[10px] text-muted">
              本场参赛选手本人不可押注自己所在舞台
            </div>
          ) : null}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-line bg-surface px-3.5 py-2 text-[10px] text-muted">
        <span>规则：{duel.config.ruleNote}</span>
        <span className="font-mono-num">
          {isCompleted ? '已完成' : isPaused ? '已暂停' : '本轮全场同步进行'}
        </span>
      </div>
    </div>
  );
}
