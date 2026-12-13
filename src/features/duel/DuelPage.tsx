import { useState } from 'react';
import {
  ArrowRight,
  Columns,
  Crosshair,
  FlagCheckered,
  Funnel,
  Lightning,
  PlusCircle,
  SquaresFour,
  Trophy,
  X
} from '@phosphor-icons/react';
import { canManageRoom } from '../../constants/game';
import { useMatchStore } from '../../store/useMatchStore';
import type { DuelParticipant, DuelStanding } from '../../types/match';
import { DuelMatchesPanel } from './DuelMatchesPanel';
import { DuelPickemCard } from './DuelPickemCard';
import { DuelStageCard } from './DuelStageCard';
import { DuelStandingsTable } from './DuelStandingsTable';
import { DuelSwissPoolDiagram } from './DuelSwissPoolDiagram';

type StatusFilter = 'all' | 'live' | 'pending' | 'completed';
type LayoutMode = 'grid' | 'row';

export function DuelPage() {
  const serverState = useMatchStore((s) => s.serverState);
  const userId = useMatchStore((s) => s.userId);
  const isAdmin = useMatchStore((s) => s.isAdmin);
  const sendAction = useMatchStore((s) => s.sendAction);
  const openModal = useMatchStore((s) => s.openModal);

  const [focusedMatchId, setFocusedMatchId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [poolFilter, setPoolFilter] = useState<string>('all');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('grid');
  const [trackedPlayerId, setTrackedPlayerId] = useState<string>('');

  if (!serverState) return null;

  const isHost = canManageRoom(serverState, userId, isAdmin);
  const duel = serverState.duel;
  const myPlayer = serverState.players.find((p) => p.ownerUserId === userId) || null;
  const myPlayerId = myPlayer?.id || null;

  const participantById = new Map<string, DuelParticipant>(
    duel.participants.map((p) => [p.playerId, p])
  );
  const standingById = new Map<string, DuelStanding>(
    duel.standings.map((st) => [st.playerId, st])
  );

  const handleToggleTrack = (playerId: string) => {
    setTrackedPlayerId((prev) => (prev === playerId ? '' : playerId));
  };

  const handleFocusMatch = (matchId: string) => {
    setStatusFilter('all');
    setPoolFilter('all');
    setFocusedMatchId(matchId);
    window.setTimeout(() => {
      const el = document.getElementById(`duel-match-${matchId}`);
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
      }
    }, 40);
    window.setTimeout(() => {
      setFocusedMatchId((prev) => (prev === matchId ? null : prev));
    }, 1800);
  };

  const currentRoundMatches = duel.matches
    .filter((m) => m.round === duel.currentRound)
    .sort((a, b) => {
      const aBye = a.status === 'bye' ? 1 : 0;
      const bBye = b.status === 'bye' ? 1 : 0;
      if (aBye !== bBye) return aBye - bBye;
      return (a.orderInRound || 0) - (b.orderInRound || 0);
    });

  const busyPlayerIds = new Set<string>();
  const occupiedStages = new Set<number>();
  for (const m of currentRoundMatches) {
    if (m.status === 'live' || m.status === 'pending_confirm') {
      if (m.stage) occupiedStages.add(m.stage);
      busyPlayerIds.add(m.p1Id);
      if (m.p2Id) busyPlayerIds.add(m.p2Id);
    }
  }

  const maxStageNum = Math.max(duel.config.stageCount || 1, currentRoundMatches.length, 1);
  const openStageNums: number[] = [];
  for (let st = 1; st <= maxStageNum; st += 1) {
    if (!occupiedStages.has(st)) openStageNums.push(st);
  }

  const liveCount = currentRoundMatches.filter((m) => m.status === 'live').length;
  const pendingCount = currentRoundMatches.filter((m) => m.status === 'pending_confirm').length;
  const completedCount = currentRoundMatches.filter((m) => m.status === 'completed').length;
  const byeCount = currentRoundMatches.filter((m) => m.status === 'bye').length;
  const pausedCount = currentRoundMatches.filter((m) => m.status === 'queued').length;
  const doneTotal = completedCount + byeCount;
  const totalCount = currentRoundMatches.length;

  const uniquePools = [...new Set(currentRoundMatches.map((m) => m.poolKey || '0-0'))];

  const visibleMatches = currentRoundMatches.filter((m) => {
    if (statusFilter === 'live' && m.status !== 'live') return false;
    if (statusFilter === 'pending' && m.status !== 'pending_confirm') return false;
    if (statusFilter === 'completed' && m.status !== 'completed' && m.status !== 'bye') {
      return false;
    }
    if (poolFilter !== 'all' && (m.poolKey || '0-0') !== poolFilter) return false;
    return true;
  });

  const myCurrentMatch = myPlayerId
    ? currentRoundMatches.find((m) => m.p1Id === myPlayerId || m.p2Id === myPlayerId) || null
    : null;

  const trackedParticipant = trackedPlayerId ? participantById.get(trackedPlayerId) || null : null;

  const gridColsClass =
    visibleMatches.length <= 1
      ? 'grid-cols-1 max-w-2xl mx-auto'
      : visibleMatches.length === 2
      ? 'grid-cols-1 md:grid-cols-2'
      : visibleMatches.length === 4
      ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4'
      : visibleMatches.length >= 7
      ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4'
      : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  const activePlayersCount = duel.participants.filter((p) => !p.withdrawn).length;
  const canExtendRound =
    duel.started &&
    !duel.completed &&
    duel.currentRoundDone &&
    activePlayersCount >= 2 &&
    duel.currentRound >= duel.config.totalRounds &&
    duel.currentRound < 7;

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 space-y-5">
      {/* Duel Top Banner */}
      <div className="esports-panel rounded-none border-t-2 border-t-accent p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-num rounded bg-accent/20 px-2 py-0.5 text-[11px] font-bold text-heading">
              1V1 SOLO RANKED // 全场同步瑞士轮
            </span>
            <span className="font-mono-num rounded border border-line-strong bg-wash/12 px-2 py-0.5 text-[11px] font-bold text-positive">
              {duel.config.ruleNote}
            </span>
            <span className="font-mono-num rounded border border-line-strong bg-wash/10 px-2 py-0.5 text-[11px] text-team-a">
              起始排位分 {duel.config.startRating}（5E ELO 作种子排序）
            </span>
          </div>

          <h2 className="font-display text-lg font-bold text-heading sm:text-xl">
            第 {duel.currentRound} / {duel.config.totalRounds} 轮
            <span className="font-mono-num ml-2.5 text-sm font-semibold text-body">
              本轮全部 {totalCount} 场同步进行 · 进度 {doneTotal}/{totalCount} 场 ·{' '}
              {duel.config.allowPlayerReport ? '已开启选手自助报分' : '仅房主/裁判录分'}
            </span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isHost && duel.canNextRound ? (
            <button
              type="button"
              onClick={() => void sendAction('duel:nextRound')}
              className="font-display inline-flex items-center gap-1.5 rounded-none bg-accent px-4 py-2 text-xs font-bold text-ink shadow-none transition hover:bg-accent  cursor-pointer"
            >
              <Lightning size={14} weight="fill" />
              <span>生成第 {duel.currentRound + 1} 轮对阵</span>
              <ArrowRight size={13} weight="bold" />
            </button>
          ) : null}

          {isHost && canExtendRound ? (
            <button
              type="button"
              onClick={() => void sendAction('duel:nextRound', { extendRound: true })}
              className="font-display inline-flex items-center gap-1.5 rounded-none border border-warning/45 bg-warning/12 px-3.5 py-2 text-xs font-bold text-heading transition hover:bg-warning/25 cursor-pointer"
            >
              <PlusCircle size={14} weight="bold" />
              <span>加赛第 {duel.currentRound + 1} 轮</span>
            </button>
          ) : null}

          {isHost ? (
            <button
              type="button"
              onClick={() =>
                openModal({
                  kind: 'confirm',
                  title: '封盘结榜确认',
                  message: duel.currentRoundDone
                    ? `当前第 ${duel.currentRound} 轮已全部完赛，确定结束排位赛并生成最终荣誉总览与导出战报吗？`
                    : `当前第 ${duel.currentRound} 轮仍有未完赛对局，确定提前封盘结榜并进入赛果总览吗？`,
                  confirmLabel: '确认结榜',
                  onConfirm: async () => {
                    await sendAction('duel:finish');
                  }
                })
              }
              className={`font-display inline-flex items-center gap-1.5 rounded-none px-4 py-2 text-xs font-bold transition  cursor-pointer ${
                duel.currentRoundDone && !duel.canNextRound
                  ? 'bg-positive text-ink hover:bg-positive shadow-none'
                  : 'border border-line-strong bg-wash/12 text-positive hover:bg-wash/25'
              }`}
            >
              <FlagCheckered size={14} weight="fill" />
              <span>{duel.completed ? '查看赛果总览' : '结束排位并结榜'}</span>
            </button>
          ) : duel.completed ? (
            <span className="inline-flex items-center gap-1 rounded-none border border-line-strong bg-wash/15 px-3 py-1.5 text-xs font-bold text-positive">
              <Trophy size={14} weight="fill" />
              排位赛已结榜
            </span>
          ) : null}
        </div>
      </div>

      {/* Round Progress & Interactive Arena Controls */}
      <div
        className="esports-panel rounded-none p-3.5 sm:px-5 space-y-3"
        data-testid="duel-arena-controls"
      >
        <div className="space-y-1.5">
          <div className="font-mono-num flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-2 text-body">
              <span className="font-bold text-heading">
                第 {duel.currentRound} 轮完赛进度：{doneTotal}/{totalCount}
              </span>
              <span className="rounded border border-line-strong bg-wash/12 px-1.5 py-0.2 text-[10px] text-positive">
                进行中 {liveCount}
              </span>
              {pendingCount > 0 ? (
                <span className="rounded border border-warning/35 bg-warning/15 px-1.5 py-0.2 text-[10px] text-heading">
                  待确认 {pendingCount}
                </span>
              ) : null}
              <span className="rounded border border-line bg-wash/5 px-1.5 py-0.2 text-[10px] text-body">
                已完赛 {completedCount}
              </span>
              {byeCount > 0 ? (
                <span className="rounded border border-line bg-wash/5 px-1.5 py-0.2 text-[10px] text-body">
                  轮空 {byeCount}
                </span>
              ) : null}
              {pausedCount > 0 ? (
                <span className="rounded border border-line bg-wash/5 px-1.5 py-0.2 text-[10px] text-body">
                  暂停 {pausedCount}
                </span>
              ) : null}
            </div>

            {trackedParticipant ? (
              <div className="flex items-center gap-1.5">
                <span className="rounded border border-accent/50 bg-accent/15 px-2 py-0.5 text-[10px] font-bold text-heading">
                  正在高亮：{trackedParticipant.name}
                </span>
                <button
                  type="button"
                  onClick={() => setTrackedPlayerId('')}
                  className="inline-flex items-center gap-0.5 rounded border border-line bg-wash/5 px-1.5 py-0.5 text-[10px] text-body hover:bg-wash/15 hover:text-heading cursor-pointer"
                >
                  <X size={10} weight="bold" />
                  <span>取消高亮</span>
                </button>
              </div>
            ) : null}
          </div>

          <progress
            max={Math.max(1, totalCount)}
            value={doneTotal}
            aria-label={`第 ${duel.currentRound} 轮完赛进度`}
            className="elo-balance-progress block"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-line pt-2.5">
          {/* Status & Pool Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex flex-wrap items-center rounded-none border border-line bg-inset p-0.5"
              role="group"
              aria-label="对局状态筛选"
            >
              {(
                [
                  { id: 'all', label: `全部 (${totalCount})` },
                  { id: 'live', label: `进行中 (${liveCount})` },
                  { id: 'pending', label: `待确认 (${pendingCount})` },
                  { id: 'completed', label: `已完赛 (${doneTotal})` }
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStatusFilter(item.id)}
                  className={`font-mono-num rounded-none px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                    statusFilter === item.id
                      ? 'bg-accent text-ink'
                      : 'text-body hover:text-heading'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {uniquePools.length >= 2 ? (
              <div
                className="inline-flex flex-wrap items-center gap-1 rounded-none border border-line bg-inset p-0.5"
                role="group"
                aria-label="战绩池筛选"
              >
                <span className="inline-flex items-center gap-1 pl-1.5 pr-0.5 text-[10px] text-muted">
                  <Funnel size={11} />
                </span>
                <button
                  type="button"
                  onClick={() => setPoolFilter('all')}
                  className={`font-mono-num rounded-none px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                    poolFilter === 'all'
                      ? 'bg-team-a text-ink'
                      : 'text-body hover:text-heading'
                  }`}
                >
                  全部池
                </button>
                {uniquePools.map((pk) => (
                  <button
                    key={pk}
                    type="button"
                    onClick={() => setPoolFilter(pk)}
                    className={`font-mono-num rounded-none px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                      poolFilter === pk
                        ? 'bg-team-a text-ink'
                        : 'text-body hover:text-heading'
                    }`}
                  >
                    {pk} 池
                  </button>
                ))}
              </div>
            ) : null}

            {myCurrentMatch ? (
              <button
                type="button"
                onClick={() => handleFocusMatch(myCurrentMatch.id)}
                className="font-mono-num inline-flex items-center gap-1 rounded-none border border-accent/50 bg-accent/15 px-2.5 py-1.5 text-[11px] font-bold text-heading transition hover:bg-accent hover:text-ink cursor-pointer"
              >
                <Crosshair size={12} weight="bold" />
                <span>我的对局</span>
              </button>
            ) : null}
          </div>

          {/* Side-by-Side Layout Mode Toggle */}
          <div
            className="inline-flex items-center rounded-none border border-line bg-inset p-0.5"
            role="group"
            aria-label="并排铺开布局模式"
          >
            <button
              type="button"
              onClick={() => setLayoutMode('grid')}
              className={`font-mono-num inline-flex items-center gap-1 rounded-none px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                layoutMode === 'grid'
                  ? 'bg-accent text-ink'
                  : 'text-body hover:text-heading'
              }`}
            >
              <SquaresFour size={13} weight="bold" />
              <span>并排网格</span>
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('row')}
              className={`font-mono-num inline-flex items-center gap-1 rounded-none px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                layoutMode === 'row'
                  ? 'bg-accent text-ink'
                  : 'text-body hover:text-heading'
              }`}
            >
              <Columns size={13} weight="bold" />
              <span>单行横排</span>
            </button>
          </div>
        </div>
      </div>

      {/* All-Round Matches Parallel Side-by-Side Arena */}
      {visibleMatches.length === 0 ? (
        <div className="esports-panel rounded-none border border-dashed border-line p-8 text-center text-sm text-body">
          当前筛选条件下暂无匹配对局，请点击上方「全部」或「全部池」重置筛选。
        </div>
      ) : layoutMode === 'row' ? (
        <div className="overflow-hidden">
          <div
            className="flex flex-nowrap gap-4 overflow-x-auto pb-2 snap-x"
            data-testid="duel-arena-row"
          >
            {visibleMatches.map((m, idx) => {
              const hitTrack =
                !trackedPlayerId || m.p1Id === trackedPlayerId || m.p2Id === trackedPlayerId;
              return (
                <DuelStageCard
                  key={m.id}
                  stageNum={m.stage ?? idx + 1}
                  state={serverState}
                  match={m}
                  openStageNums={openStageNums}
                  standingById={standingById}
                  participantById={participantById}
                  myPlayerId={myPlayerId}
                  userId={userId}
                  isHost={isHost}
                  highlighted={focusedMatchId === m.id}
                  dimmed={Boolean(trackedPlayerId && !hitTrack)}
                  trackedPlayerId={trackedPlayerId}
                  onTrackPlayer={handleToggleTrack}
                  layoutMode="row"
                />
              );
            })}
          </div>
        </div>
      ) : (
        <div className={`grid gap-4 ${gridColsClass}`} data-testid="duel-arena-grid">
          {visibleMatches.map((m, idx) => {
            const hitTrack =
              !trackedPlayerId || m.p1Id === trackedPlayerId || m.p2Id === trackedPlayerId;
            return (
              <DuelStageCard
                key={m.id}
                stageNum={m.stage ?? idx + 1}
                state={serverState}
                match={m}
                openStageNums={openStageNums}
                standingById={standingById}
                participantById={participantById}
                myPlayerId={myPlayerId}
                userId={userId}
                isHost={isHost}
                highlighted={focusedMatchId === m.id}
                dimmed={Boolean(trackedPlayerId && !hitTrack)}
                trackedPlayerId={trackedPlayerId}
                onTrackPlayer={handleToggleTrack}
                layoutMode="grid"
              />
            );
          })}
        </div>
      )}

      {/* Interactive Swiss Pool Diagram */}
      <DuelSwissPoolDiagram
        duel={duel}
        myPlayerId={myPlayerId}
        isHost={isHost}
        openStageNums={openStageNums}
        busyPlayerIds={busyPlayerIds}
        trackedPlayerId={trackedPlayerId}
        onTrackPlayer={handleToggleTrack}
        onFocusMatch={handleFocusMatch}
      />

      {/* Standings + Results / Paused Controls */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <DuelStandingsTable
            standings={duel.standings}
            myPlayerId={myPlayerId}
            isHost={isHost}
            completed={duel.completed}
          />
        </div>
        <div className="xl:col-span-5">
          <DuelMatchesPanel
            matches={duel.matches}
            currentRound={duel.currentRound}
            openStageNums={openStageNums}
            busyPlayerIds={busyPlayerIds}
            participantById={participantById}
            isHost={isHost}
            completed={duel.completed}
          />
        </div>
      </div>

      {/* Pick'Em Leaderboard */}
      <DuelPickemCard leaders={duel.pickemLeaderboard} />
    </section>
  );
}
