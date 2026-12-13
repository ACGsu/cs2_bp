import { ArrowCounterClockwise, Code, Copy, Crown, Star, Trophy } from '@phosphor-icons/react';
import { Avatar } from '../../components/common/Avatar';
import { EloBadge } from '../../components/common/EloBadge';
import {
  calcAvgElo,
  canManageRoom,
  computeMvpTally,
  computeSeriesSummary,
  getDeciderMapNum,
  getPlayer,
  getSeriesFormat,
  getTeamName,
  isDuelFormat,
  resolvePickSides
} from '../../constants/game';
import { getMapMeta } from '../../constants/maps';
import {
  buildMatchAnnouncement,
  buildMatchExportJson,
  copyToClipboard
} from '../../services/export';
import { useMatchStore } from '../../store/useMatchStore';
import { DuelSummaryView } from '../duel/DuelSummaryView';
import { PickemPanel } from './PickemPanel';
import { PostmatchPanel } from './PostmatchPanel';

export function SummaryPage() {
  const serverState = useMatchStore((s) => s.serverState);
  const userId = useMatchStore((s) => s.userId);
  const isAdmin = useMatchStore((s) => s.isAdmin);
  const sendAction = useMatchStore((s) => s.sendAction);
  const pushToast = useMatchStore((s) => s.pushToast);
  const openModal = useMatchStore((s) => s.openModal);

  if (!serverState) return null;

  const isHost = canManageRoom(serverState, userId, isAdmin);
  if (isDuelFormat(serverState)) {
    return <DuelSummaryView state={serverState} userId={userId} isHost={isHost} />;
  }
  const seriesFormat = getSeriesFormat(serverState);
  const deciderMapNum = getDeciderMapNum(serverState);
  const announcement = buildMatchAnnouncement(serverState);
  const avgA = calcAvgElo(serverState, serverState.draft.teamA);
  const avgB = calcAvgElo(serverState, serverState.draft.teamB);
  const totalElo = avgA + avgB || 1;
  const summary = computeSeriesSummary(serverState);
  const mvp = computeMvpTally(serverState);
  const scoreByMapNum = new Map(serverState.postmatch.mapScores.map((m) => [m.mapNum, m]));
  const mvpLeaderIds = new Set(mvp.leaders.map((l) => l.player.id));

  const handleCopyAnnouncement = async () => {
    const ok = await copyToClipboard(announcement);
    pushToast(ok ? '已复制赛程公告' : '复制失败，请手动复制', ok ? 'success' : 'error');
  };

  const handleExportJson = async () => {
    const json = buildMatchExportJson(serverState);
    const ok = await copyToClipboard(json);
    pushToast(ok ? '已复制对阵 JSON' : '复制失败，请手动复制', ok ? 'success' : 'error');
  };

  return (
    <section className="mx-auto max-w-[1400px] px-4 py-5 sm:px-6 space-y-5">
      {/* Head Card */}
      <div className="esports-panel rounded-none border-t-2 border-t-accent p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="font-mono-num text-xs font-bold tracking-wider text-heading">
            OFFICIAL MATCH SHEET // ROOM #{serverState.roomId}
          </div>
          <h2 className="font-display mt-1 text-xl font-bold text-heading sm:text-2xl">
            {serverState.room.title}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleCopyAnnouncement()}
            className="font-display inline-flex items-center gap-1.5 rounded-none bg-accent px-4 py-2 text-xs font-bold text-ink shadow-none transition hover:bg-accent  cursor-pointer"
          >
            <Copy size={14} weight="bold" />
            <span>复制赛程公告</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportJson()}
            className="font-mono-num inline-flex items-center gap-1.5 rounded-none border border-line bg-wash/5 px-3.5 py-2 text-xs font-semibold text-heading transition hover:border-line hover:bg-wash/10  cursor-pointer"
          >
            <Code size={14} weight="bold" />
            <span>导出 JSON</span>
          </button>

          {isHost ? (
            <button
              type="button"
              onClick={() =>
                openModal({
                  kind: 'confirm',
                  title: '开启新一轮对阵',
                  message:
                    '确定要清空当前选人与 BP 记录并返回房间大厅吗？（所有队员将在大厅重新就位）',
                  confirmLabel: '确认重置',
                  onConfirm: async () => {
                    await sendAction('match:reset');
                  }
                })
              }
              className="font-display inline-flex items-center gap-1.5 rounded-none border border-accent/50 bg-accent/12 px-3.5 py-2 text-xs font-bold text-heading transition hover:bg-accent hover:text-ink  cursor-pointer"
            >
              <ArrowCounterClockwise size={14} weight="bold" />
              <span>开启新一轮</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Live / Final BO5 Scoreboard Banner */}
      {summary.playedMaps > 0 || mvp.leaders.length > 0 ? (
        <div className="esports-panel-elevated rounded-none border border-warning/25 px-4 py-4 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-display truncate text-base font-bold text-team-a sm:text-lg">
                {serverState.room.teamAName}
              </span>
              {summary.seriesWinner === 'A' ? (
                <span className="font-mono-num inline-flex items-center gap-1 rounded-none bg-wash/20 px-2 py-0.5 text-[10px] font-bold text-positive">
                  <Trophy size={11} weight="fill" />
                  CHAMPION
                </span>
              ) : null}
            </div>

            <div className="flex flex-col items-center">
              <div className="font-mono-num flex items-center gap-3 text-2xl font-bold text-heading sm:text-3xl">
                <span className="text-team-a">{summary.winsA}</span>
                <span className="text-muted">:</span>
                <span className="text-heading">{summary.winsB}</span>
              </div>
              <div className="font-mono-num text-[11px] text-body">
                总回合 {summary.totalRoundsA} : {summary.totalRoundsB}
                {mvp.leaders.length > 0
                  ? ` · MVP: ${mvp.leaders.map((l) => l.player.name).join(' / ')}`
                  : ''}
              </div>
            </div>

            <div className="flex items-center gap-2 min-w-0">
              {summary.seriesWinner === 'B' ? (
                <span className="font-mono-num inline-flex items-center gap-1 rounded-none bg-wash/20 px-2 py-0.5 text-[10px] font-bold text-positive">
                  <Trophy size={11} weight="fill" />
                  CHAMPION
                </span>
              ) : null}
              <span className="font-display truncate text-base font-bold text-heading sm:text-lg">
                {serverState.room.teamBName}
              </span>
            </div>
          </div>
        </div>
      ) : null}

      {/* Team ELO Balance Comparison */}
      <div className="esports-panel rounded-none px-4 py-4 sm:px-5 space-y-2.5">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between text-xs font-bold">
          <div className="flex items-center justify-between gap-3 sm:contents">
            <span className="font-mono-num min-w-0 truncate text-team-a">
              {serverState.room.teamAName} · AVG {avgA}
            </span>
            <span className="font-mono-num min-w-0 truncate text-heading sm:order-3">
              AVG {avgB} · {serverState.room.teamBName}
            </span>
          </div>
          <span className="font-mono-num self-center rounded-none border border-line bg-wash/4 px-2.5 py-0.5 text-[11px] text-body sm:order-2">
            均分差 {Math.abs(avgA - avgB)} ELO
          </span>
        </div>
        <progress
          max={totalElo}
          value={avgA}
          aria-label="双方均分平衡对比"
          className="elo-balance-progress block"
        />
      </div>

      {/* Team Rosters */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {(['A', 'B'] as const).map((key) => {
          const isA = key === 'A';
          const ids = isA ? serverState.draft.teamA : serverState.draft.teamB;
          const avg = isA ? avgA : avgB;

          return (
            <div
              key={key}
              className={`esports-panel rounded-none overflow-hidden border-t-2 ${
                isA ? 'border-t-line-strong' : 'border-t-warning'
              }`}
            >
              <div className="flex items-center justify-between border-b border-line bg-surface px-4 py-3">
                <span className="font-display text-base font-bold text-heading">
                  {getTeamName(serverState, key)}
                </span>
                <span
                  className={`font-mono-num text-xs font-bold ${
                    isA ? 'text-team-a' : 'text-heading'
                  }`}
                >
                  AVG {avg}
                </span>
              </div>

              <div className="space-y-2 p-3.5">
                {ids.map((id, i) => {
                  const p = getPlayer(serverState, id);
                  if (!p) {
                    return (
                      <div
                        key={id}
                        className="font-mono-num rounded-none border border-dashed border-line px-3 py-2 text-xs text-muted"
                      >
                        已移除成员
                      </div>
                    );
                  }
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2.5 rounded-none border border-line bg-inset px-3 py-2"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <Avatar
                          name={p.name}
                          color={p.color}
                          avatarUrl={p.avatarUrl}
                          size="sm"
                        />
                        <div className="flex min-w-0 items-center gap-1.5">
                          {i === 0 ? (
                            <Star
                              size={12}
                              weight="fill"
                              className={isA ? 'shrink-0 text-team-a' : 'shrink-0 text-heading'}
                            />
                          ) : null}
                          <span className="truncate text-sm font-bold text-heading">{p.name}</span>
                          {mvpLeaderIds.has(p.id) ? (
                            <span className="font-mono-num inline-flex items-center gap-0.5 rounded border border-warning/50 bg-warning/18 px-1.5 py-0.2 text-[10px] font-bold text-heading shrink-0">
                              <Crown size={10} weight="fill" />
                              MVP
                            </span>
                          ) : null}
                          <span className="font-mono-num hidden sm:inline text-[11px] text-body">
                            · {p.role}
                          </span>
                        </div>
                      </div>
                      <EloBadge elo={p.elo} compact />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Series Maps */}
      <div className="esports-panel rounded-none overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-4 py-3 sm:px-5">
          <h3 className="font-display text-sm font-bold tracking-wide text-heading">
            {seriesFormat} SERIES MAPS
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            {serverState.veto.bans.map((b) => {
              const m = getMapMeta(b.mapId);
              return (
                <span
                  key={b.mapId}
                  className="font-mono-num rounded-none border border-warning/40 bg-warning/12 px-2 py-0.5 text-[11px] font-semibold text-heading"
                >
                  BAN: {m ? m.name : b.mapId} ({getTeamName(serverState, b.by)})
                </span>
              );
            })}
          </div>
        </div>

        <div
          className={`grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 ${
            seriesFormat === 'BO3' ? 'lg:grid-cols-3' : 'lg:grid-cols-5'
          }`}
        >
          {serverState.veto.picks.map((p) => {
            const m = getMapMeta(p.mapId);
            const { ctTeamName, tTeamName } = resolvePickSides(p, serverState);
            const mapScore = scoreByMapNum.get(p.mapNum) || null;
            return (
              <div
                key={p.mapId}
                className="map-photo relative flex min-h-[168px] flex-col justify-between overflow-hidden rounded-none border border-line-strong bg-inset p-3.5"
              >
                {m ? (
                  <img
                    src={m.image}
                    alt={m.name}
                    className="absolute inset-0 h-full w-full object-cover opacity-75"
                  />
                ) : null}
                <div className="pointer-events-none absolute inset-0 map-scrim" />

                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span className="font-display rounded bg-positive px-2 py-0.5 text-[10px] font-bold text-ink">
                    MAP {p.mapNum}
                  </span>
                  <span className="font-mono-num truncate text-[10px] font-semibold text-body">
                    {getTeamName(serverState, p.pickedBy)}
                  </span>
                </div>

                <div className="relative z-10 my-2">
                  <div className="font-display text-lg font-bold text-heading">
                    {m ? m.name : p.mapId}
                  </div>
                  <div className="text-xs text-body">{m?.cn || ''}</div>
                </div>

                <div className="font-mono-num relative z-10 space-y-0.5 border-t border-line pt-2 text-[11px]">
                  <div className="truncate text-team-a">CT: {ctTeamName}</div>
                  <div className="truncate text-heading">T: {tTeamName}</div>
                  {mapScore ? (
                    <div className="mt-1 flex items-center justify-between rounded bg-black/55 px-2 py-0.5 text-xs font-bold text-heading">
                      <span>
                        {mapScore.scoreA} : {mapScore.scoreB}
                      </span>
                      <span
                        className={
                          mapScore.scoreA > mapScore.scoreB
                            ? 'text-team-a'
                            : mapScore.scoreB > mapScore.scoreA
                            ? 'text-heading'
                            : 'text-body'
                        }
                      >
                        {mapScore.scoreA > mapScore.scoreB
                          ? getTeamName(serverState, 'A')
                          : mapScore.scoreB > mapScore.scoreA
                          ? getTeamName(serverState, 'B')
                          : 'DRAW'}
                      </span>
                    </div>
                  ) : summary.seriesWinner ? (
                    <div className="mt-1 text-[10px] text-body">
                      {seriesFormat} 已决胜 · 未进行
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}

          {serverState.veto.decider
            ? (() => {
                const decider = serverState.veto.decider;
                const dm = getMapMeta(decider.mapId);
                const mapScore = scoreByMapNum.get(deciderMapNum) || null;
                const sideTxt =
                  decider.sideMode === 'KNIFE'
                    ? 'KNIFE FOR SIDE (拼刀)'
                    : decider.sideMode === 'A_CT'
                    ? `CT: ${getTeamName(serverState, 'A')}`
                    : `CT: ${getTeamName(serverState, 'B')}`;

                return (
                  <div className="map-photo relative flex min-h-[168px] flex-col justify-between overflow-hidden rounded-none border border-accent/70 bg-inset p-3.5">
                    {dm ? (
                      <img
                        src={dm.image}
                        alt={dm.name}
                        className="absolute inset-0 h-full w-full object-cover opacity-75"
                      />
                    ) : null}
                    <div className="pointer-events-none absolute inset-0 map-scrim" />

                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <span className="font-display rounded bg-accent px-2 py-0.5 text-[10px] font-bold text-ink">
                        MAP {deciderMapNum}
                      </span>
                      <span className="font-mono-num text-[10px] font-bold text-heading">
                        DECIDER
                      </span>
                    </div>

                    <div className="relative z-10 my-2">
                      <div className="font-display text-lg font-bold text-heading">
                        {dm ? dm.name : decider.mapId}
                      </div>
                      <div className="text-xs text-body">{dm?.cn || ''}</div>
                    </div>

                    <div className="font-mono-num relative z-10 space-y-1 border-t border-line pt-2 text-[11px] font-bold text-heading">
                      <div className="truncate">{sideTxt}</div>
                      {mapScore ? (
                        <div className="flex items-center justify-between rounded bg-black/55 px-2 py-0.5 text-xs font-bold text-heading">
                          <span>
                            {mapScore.scoreA} : {mapScore.scoreB}
                          </span>
                          <span
                            className={
                              mapScore.scoreA > mapScore.scoreB
                                ? 'text-team-a'
                                : mapScore.scoreB > mapScore.scoreA
                                ? 'text-heading'
                                : 'text-body'
                            }
                          >
                            {mapScore.scoreA > mapScore.scoreB
                              ? getTeamName(serverState, 'A')
                              : mapScore.scoreB > mapScore.scoreA
                              ? getTeamName(serverState, 'B')
                              : 'DRAW'}
                          </span>
                        </div>
                      ) : summary.seriesWinner ? (
                        <div className="text-[10px] font-normal text-body">
                          {seriesFormat} 已决胜 · 未进行
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })()
            : null}
        </div>
      </div>

      {/* Spectator Pick'Em Predictions */}
      <PickemPanel state={serverState} userId={userId} />

      {/* Post-Match Scoreboard, Export & MVP Voting */}
      <PostmatchPanel state={serverState} userId={userId} />

      {/* Text Announcement Preview */}
      <div className="esports-panel rounded-none p-4 sm:p-5 space-y-2">
        <div className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-body">
          赛前赛程公告（含阵容与 {seriesFormat} 地图 BP）
        </div>
        <pre className="font-mono-num m-0 overflow-x-auto whitespace-pre-wrap rounded-none border border-line bg-inset p-4 text-xs leading-relaxed text-heading">
          {announcement}
        </pre>
      </div>
    </section>
  );
}
