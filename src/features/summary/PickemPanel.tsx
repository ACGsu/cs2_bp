import { useState } from 'react';
import {
  CaretDown,
  CaretUp,
  CheckCircle,
  Crown,
  Eye,
  Lock,
  LockOpen,
  Trophy,
  Users
} from '@phosphor-icons/react';
import { Avatar } from '../../components/common/Avatar';
import {
  calcAvgElo,
  canManageRoom,
  computeMyRole,
  computePickemStats,
  computeSeriesSummary,
  evaluatePickemVote,
  getPickemScoreOptions,
  getSeriesFormat,
  getTeamName
} from '../../constants/game';
import { useMatchStore } from '../../store/useMatchStore';
import type { PickemOutcome, PickemScoreOption, PublicRoomState, TeamKey } from '../../types/match';

interface PickemPanelProps {
  state: PublicRoomState;
  userId: string | null;
  compact?: boolean;
}

const OUTCOME_BADGE: Record<Exclude<PickemOutcome, 'PENDING'>, { label: string; cls: string }> = {
  EXACT: {
    label: '精准命中',
    cls: 'border-warning/55 bg-warning/18 text-heading'
  },
  HIT: {
    label: '猜中胜方',
    cls: 'border-line-strong bg-wash/15 text-positive'
  },
  MISS: {
    label: '预测落空',
    cls: 'border-line bg-wash/5 text-body'
  }
};

export function PickemPanel({ state, userId, compact = false }: PickemPanelProps) {
  const isAdmin = useMatchStore((s) => s.isAdmin);
  const sendAction = useMatchStore((s) => s.sendAction);
  const pushToast = useMatchStore((s) => s.pushToast);

  const [pendingScore, setPendingScore] = useState<PickemScoreOption | null>(null);
  const [showVotesInCompact, setShowVotesInCompact] = useState(false);

  const isHost = canManageRoom(state, userId, isAdmin);
  const myRole = computeMyRole(state, userId, isAdmin);
  const ownsPlayerSlot = Boolean(userId && state.players.some((p) => p.ownerUserId === userId));
  const amISpectator = !ownsPlayerSlot && (myRole === 'spectator' || myRole === 'admin');

  const seriesFormat = getSeriesFormat(state);
  const scoreOptions = getPickemScoreOptions(state);
  const summary = computeSeriesSummary(state);
  const stats = computePickemStats(state, summary);
  const myVote = state.pickem.votes.find((v) => v.userId === userId) || null;
  const activeScoreChoice: PickemScoreOption | null = myVote ? myVote.seriesScore : pendingScore;

  const canVote =
    state.draft.completed &&
    !state.pickem.locked &&
    (!state.pickem.spectatorOnly || amISpectator);

  const avgA = calcAvgElo(state, state.draft.teamA);
  const avgB = calcAvgElo(state, state.draft.teamB);

  const handlePickWinner = async (winner: TeamKey) => {
    if (!canVote) return;
    const seriesScore = myVote ? myVote.seriesScore : pendingScore;
    const res = await sendAction('pickem:vote', { winner, seriesScore });
    if (res.ok) {
      setPendingScore(null);
    }
  };

  const handlePickScore = async (seriesScore: PickemScoreOption | null) => {
    if (!canVote) return;
    if (myVote) {
      await sendAction('pickem:vote', {
        winner: myVote.winner,
        seriesScore
      });
      return;
    }
    setPendingScore(seriesScore);
    if (seriesScore !== null) {
      pushToast(`已预选比分 ${seriesScore}，请点击上方支持队伍完成投票`, 'info');
    }
  };

  const showVotesList = !compact || showVotesInCompact;

  return (
    <div className="esports-panel rounded-none overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-none border border-warning/35 bg-warning/12 text-heading">
            <Trophy size={15} weight="bold" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-sm font-bold tracking-wide text-heading">
                SPECTATOR PICK&apos;EM // 胜负竞猜
              </h3>
              <span
                className={`font-mono-num rounded-none border px-2 py-0.5 text-[10px] font-bold ${
                  state.pickem.locked
                    ? 'border-accent/45 bg-accent/15 text-heading'
                    : 'border-line-strong bg-wash/12 text-positive'
                }`}
              >
                {state.pickem.locked ? '已封盘锁定' : '竞猜开放中'}
              </span>
              {state.pickem.spectatorOnly ? (
                <span className="font-mono-num rounded-none border border-line-strong bg-wash/12 px-2 py-0.5 text-[10px] font-semibold text-signal">
                  仅观战席
                </span>
              ) : null}
            </div>
            <div className="font-mono-num mt-0.5 text-[11px] text-body">
              观战席 {stats.spectatorTotal} 票 · 全房总计 {stats.totalVotes} 票
              {state.spectators.length > 0 ? ` · 当前观战席在线 ${state.spectators.length} 人` : ''}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isHost ? (
            <>
              <button
                type="button"
                onClick={() =>
                  void sendAction('pickem:setMode', {
                    spectatorOnly: !state.pickem.spectatorOnly
                  })
                }
                className="font-mono-num inline-flex items-center gap-1.5 rounded-none border border-line bg-wash/5 px-2.5 py-1.5 text-[11px] font-semibold text-heading transition hover:border-line hover:bg-wash/10 cursor-pointer"
                title="切换仅观战席可投或全员可投"
              >
                {state.pickem.spectatorOnly ? (
                  <Eye size={13} weight="bold" className="text-signal" />
                ) : (
                  <Users size={13} weight="bold" className="text-team-a" />
                )}
                <span>{state.pickem.spectatorOnly ? '仅观战席可投' : '全员可参与'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  void sendAction('pickem:toggleLock', { locked: !state.pickem.locked })
                }
                className={`font-mono-num inline-flex items-center gap-1.5 rounded-none border px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                  state.pickem.locked
                    ? 'border-line-strong bg-wash/12 text-positive hover:bg-wash/20'
                    : 'border-accent/45 bg-accent/12 text-heading hover:bg-accent/22'
                }`}
              >
                {state.pickem.locked ? (
                  <>
                    <LockOpen size={13} weight="bold" />
                    <span>重新开放</span>
                  </>
                ) : (
                  <>
                    <Lock size={13} weight="bold" />
                    <span>立即封盘</span>
                  </>
                )}
              </button>
            </>
          ) : null}

          {compact ? (
            <button
              type="button"
              onClick={() => setShowVotesInCompact((prev) => !prev)}
              className="font-mono-num inline-flex items-center gap-1 rounded-none border border-line bg-wash/5 px-2.5 py-1.5 text-[11px] text-body transition hover:bg-wash/10 cursor-pointer"
            >
              <span>{showVotesInCompact ? '收起明细' : `查看明细 (${stats.totalVotes})`}</span>
              {showVotesInCompact ? <CaretUp size={12} /> : <CaretDown size={12} />}
            </button>
          ) : null}
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {/* Voting Controls */}
        {state.pickem.spectatorOnly && !amISpectator ? (
          <div className="rounded-none border border-line-strong bg-wash/8 px-3.5 py-2.5 text-xs text-signal">
            房主已开启「仅观战席竞猜」模式，当前参赛选手仅可浏览实时支持率风向；如需全员互动可由房主切换为「全员可参与」。
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(['A', 'B'] as const).map((teamKey) => {
                const isA = teamKey === 'A';
                const isSelected = myVote?.winner === teamKey;
                const votesCount = isA ? stats.teamAVotes : stats.teamBVotes;
                const pct = isA ? stats.teamAPct : stats.teamBPct;
                const avgElo = isA ? avgA : avgB;

                return (
                  <button
                    key={teamKey}
                    type="button"
                    disabled={!canVote}
                    onClick={() => void handlePickWinner(teamKey)}
                    className={`group relative flex items-center justify-between gap-3 rounded-none border p-3.5 text-left transition ${
                      isSelected
                        ? isA
                          ? 'team-a-glow bg-wash/12'
                          : 'team-b-glow bg-warning/12'
                        : 'border-line bg-inset hover:border-line hover:bg-surface'
                    } disabled:cursor-not-allowed disabled:opacity-65 cursor-pointer`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-mono-num rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            isA
                              ? 'bg-wash/20 text-team-a'
                              : 'bg-warning/20 text-heading'
                          }`}
                        >
                          TEAM {teamKey}
                        </span>
                        <span className="font-mono-num text-[11px] text-body">
                          AVG {avgElo}
                        </span>
                        {isSelected ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-wash/20 px-2 py-0.5 text-[10px] font-bold text-positive">
                            <CheckCircle size={11} weight="fill" />
                            <span>我的支持</span>
                          </span>
                        ) : null}
                      </div>
                      <div className="font-display mt-1.5 truncate text-base font-bold text-heading">
                        {getTeamName(state, teamKey)}
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div
                        className={`font-mono-num text-lg font-bold ${
                          isA ? 'text-team-a' : 'text-heading'
                        }`}
                      >
                        {stats.totalVotes > 0 ? `${pct}%` : '--'}
                      </div>
                      <div className="font-mono-num text-[11px] text-body">
                        {votesCount} 票
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Score Prediction Chips */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-none border border-line bg-inset px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-num text-[11px] font-semibold text-body">
                  {seriesFormat} 比分预测（可选）：
                </span>
                <button
                  type="button"
                  disabled={!canVote}
                  onClick={() => void handlePickScore(null)}
                  className={`font-mono-num rounded-none border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                    activeScoreChoice === null
                      ? 'border-line bg-wash/12 text-heading'
                      : 'border-line bg-wash/4 text-body hover:border-line hover:text-heading'
                  }`}
                >
                  仅猜胜负
                </button>
                {scoreOptions.map((scoreOpt) => {
                  const active = activeScoreChoice === scoreOpt;
                  return (
                    <button
                      key={scoreOpt}
                      type="button"
                      disabled={!canVote}
                      onClick={() => void handlePickScore(scoreOpt)}
                      className={`font-mono-num rounded-none border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                        active
                          ? 'border-accent/70 bg-accent/20 text-heading'
                          : 'border-line bg-wash/4 text-body hover:border-line hover:text-heading'
                      }`}
                    >
                      {scoreOpt}
                    </button>
                  );
                })}
              </div>

              {myVote ? (
                <div className="font-mono-num text-[11px] text-body">
                  当前已投：<span className="font-bold text-heading">{getTeamName(state, myVote.winner)}</span>
                  {myVote.seriesScore ? ` · ${myVote.seriesScore}` : ' · 仅胜负'}
                </div>
              ) : (
                <div className="font-mono-num text-[11px] text-muted">
                  {state.pickem.locked ? '竞猜已锁定，等待赛果验票' : '点击上方阵营即可提交/改投'}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Distribution Bars */}
        <div className="space-y-3 rounded-none border border-line bg-inset p-3.5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs font-bold">
              <span className="font-mono-num truncate text-team-a">
                {state.room.teamAName} · {stats.totalVotes > 0 ? `${stats.teamAPct}%` : '0%'} ({stats.teamAVotes})
              </span>
              <span className="font-mono-num shrink-0 text-[10px] uppercase tracking-wider text-body">
                全房风向 ({stats.totalVotes})
              </span>
              <span className="font-mono-num truncate text-heading">
                ({stats.teamBVotes}) {stats.totalVotes > 0 ? `${stats.teamBPct}%` : '0%'} · {state.room.teamBName}
              </span>
            </div>
            <progress
              max={Math.max(1, stats.totalVotes)}
              value={stats.totalVotes === 0 ? 0 : stats.teamAVotes}
              aria-label="全房胜负竞猜支持率对比"
              className={
                stats.totalVotes === 0 ? 'pickem-progress pickem-progress-empty block' : 'pickem-progress block'
              }
            />
          </div>

          {stats.spectatorTotal > 0 || state.spectators.length > 0 ? (
            <div className="space-y-1.5 border-t border-line pt-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                <span className="font-mono-num truncate text-team-a">
                  观战 A: {stats.spectatorTotal > 0 ? `${stats.spectatorAPct}%` : '0%'} ({stats.spectatorAVotes})
                </span>
                <span className="font-mono-num shrink-0 text-[10px] text-signal">
                  观战席专属风向 ({stats.spectatorTotal})
                </span>
                <span className="font-mono-num truncate text-heading">
                  ({stats.spectatorBVotes}) {stats.spectatorTotal > 0 ? `${stats.spectatorBPct}%` : '0%'} :观战 B
                </span>
              </div>
              <progress
                max={Math.max(1, stats.spectatorTotal)}
                value={stats.spectatorTotal === 0 ? 0 : stats.spectatorAVotes}
                aria-label="观战席胜负竞猜支持率对比"
                className={
                  stats.spectatorTotal === 0
                    ? 'pickem-progress pickem-progress-empty block'
                    : 'pickem-progress block'
                }
              />
            </div>
          ) : null}
        </div>

        {/* Post-Match Settlement Banner */}
        {summary.seriesWinner && stats.totalVotes > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-none border border-warning/35 bg-warning/10 px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-heading">
              <Crown size={15} weight="fill" className="text-heading" />
              <span>
                赛果已出（{getTeamName(state, summary.seriesWinner)} {summary.winsA}:{summary.winsB}）· 自动验票结算
              </span>
            </div>
            <div className="font-mono-num flex flex-wrap items-center gap-2 text-[11px]">
              <span className="rounded bg-warning/20 px-2 py-0.5 font-bold text-heading">
                精准命中 {stats.exactCount}
              </span>
              <span className="rounded bg-wash/20 px-2 py-0.5 font-bold text-positive">
                猜中胜方 {stats.hitCount}
              </span>
              <span className="rounded bg-wash/8 px-2 py-0.5 text-body">
                落空 {stats.missCount}
              </span>
            </div>
          </div>
        ) : null}

        {/* Prediction Wall */}
        {showVotesList ? (
          state.pickem.votes.length === 0 ? (
            <div className="rounded-none border border-dashed border-line bg-inset/70 px-4 py-4 text-center text-xs text-body">
              暂无竞猜记录——欢迎观战席与双方队员抢先预测本轮胜负与 {seriesFormat} 比分！
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {state.pickem.votes.map((vote) => {
                const outcome = evaluatePickemVote(vote, summary);
                const isTeamA = vote.winner === 'A';

                return (
                  <div
                    key={vote.userId}
                    className={`flex items-center justify-between gap-2 rounded-none border px-3 py-2 ${
                      vote.userId === userId
                        ? 'border-accent/45 bg-accent/8'
                        : 'border-line bg-inset'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <Avatar name={vote.voterName} color={vote.voterColor} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-bold text-heading">
                            {vote.voterName}
                          </span>
                          <span
                            className={`font-mono-num shrink-0 rounded px-1 py-0.5 text-[9px] font-semibold ${
                              vote.isSpectator
                                ? 'bg-wash/20 text-signal'
                                : 'bg-wash/8 text-body'
                            }`}
                          >
                            {vote.isSpectator ? '观战' : '队员'}
                          </span>
                        </div>
                        <div className="font-mono-num mt-0.5 flex items-center gap-1.5 text-[11px]">
                          <span className={isTeamA ? 'text-team-a font-bold' : 'text-heading font-bold'}>
                            {getTeamName(state, vote.winner)}
                          </span>
                          {vote.seriesScore ? (
                            <span className="rounded bg-wash/8 px-1.5 py-0.2 text-[10px] text-heading">
                              {vote.seriesScore}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    {outcome !== 'PENDING' ? (
                      <span
                        className={`font-mono-num shrink-0 rounded-none border px-2 py-0.5 text-[10px] font-bold ${OUTCOME_BADGE[outcome].cls}`}
                      >
                        {OUTCOME_BADGE[outcome].label}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )
        ) : null}
      </div>
    </div>
  );
}
