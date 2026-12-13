import {
  ArrowCounterClockwise,
  ArrowLeft,
  Code,
  Copy,
  DownloadSimple,
  Fire,
  Medal,
  Sparkle,
  Trophy
} from '@phosphor-icons/react';
import {
  buildDuelExportJson,
  buildDuelReportText,
  copyToClipboard,
  downloadTextFile
} from '../../services/export';
import { useMatchStore } from '../../store/useMatchStore';
import type { DuelParticipant, PublicRoomState } from '../../types/match';
import { DuelPickemCard } from './DuelPickemCard';
import { DuelStandingsTable } from './DuelStandingsTable';
import { DuelSwissPoolDiagram } from './DuelSwissPoolDiagram';

interface DuelSummaryViewProps {
  state: PublicRoomState;
  userId: string | null;
  isHost: boolean;
}

export function DuelSummaryView({ state, userId, isHost }: DuelSummaryViewProps) {
  const sendAction = useMatchStore((s) => s.sendAction);
  const pushToast = useMatchStore((s) => s.pushToast);
  const openModal = useMatchStore((s) => s.openModal);

  const duel = state.duel;
  const myPlayer = state.players.find((p) => p.ownerUserId === userId) || null;
  const participantById = new Map<string, DuelParticipant>(
    duel.participants.map((p) => [p.playerId, p])
  );

  const reportText = buildDuelReportText(state);
  const champion = duel.standings[0] || null;
  const rounds = [...new Set(duel.matches.map((m) => m.round))].sort((a, b) => a - b);

  const handleCopyReport = async () => {
    const ok = await copyToClipboard(reportText);
    pushToast(ok ? '已复制 1v1 单挑群战报文本' : '复制失败，请手动复制', ok ? 'success' : 'error');
  };

  const handleCopyJson = async () => {
    const json = buildDuelExportJson(state);
    const ok = await copyToClipboard(json);
    pushToast(ok ? '已复制 1v1 完整赛果 JSON' : '复制失败，请手动复制', ok ? 'success' : 'error');
  };

  const handleDownloadJson = () => {
    const json = buildDuelExportJson(state);
    const ok = downloadTextFile(`cs2-1v1-${state.roomId}.json`, json);
    pushToast(ok ? '已下载 1v1 赛果 JSON 档案' : '下载失败，请尝试复制 JSON', ok ? 'success' : 'error');
  };

  return (
    <section className="mx-auto max-w-[1400px] px-4 py-5 sm:px-6 space-y-5">
      {/* Header & Export Toolbar */}
      <div className="esports-panel rounded-none border-t-2 border-t-accent p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-num text-xs font-bold tracking-wider text-heading">
              1V1 SOLO RANKED REPORT // ROOM #{state.roomId}
            </span>
            <span className="font-mono-num inline-flex items-center gap-1 rounded border border-line-strong bg-wash/12 px-2 py-0.5 text-[11px] font-bold text-positive">
              {duel.config.ruleNote} · 统一起始 {duel.config.startRating} 分
            </span>
          </div>
          <h2 className="font-display text-xl font-bold text-heading sm:text-2xl">
            {state.room.title}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyReport()}
            className="font-display inline-flex items-center gap-1.5 rounded-none bg-accent px-4 py-2 text-xs font-bold text-ink shadow-none transition hover:bg-accent  cursor-pointer"
          >
            <Copy size={14} weight="bold" />
            <span>复制战报文本</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopyJson()}
            className="font-mono-num inline-flex items-center gap-1.5 rounded-none border border-line bg-wash/5 px-3 py-2 text-xs font-semibold text-heading transition hover:border-line hover:bg-wash/10 cursor-pointer"
          >
            <Code size={14} weight="bold" />
            <span>复制 JSON</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            className="font-mono-num inline-flex items-center gap-1.5 rounded-none border border-line bg-wash/5 px-3 py-2 text-xs font-semibold text-heading transition hover:border-line hover:bg-wash/10 cursor-pointer"
          >
            <DownloadSimple size={14} weight="bold" />
            <span>下载档案</span>
          </button>

          {isHost ? (
            <>
              <button
                type="button"
                onClick={() => void sendAction('duel:reopen')}
                className="font-display inline-flex items-center gap-1.5 rounded-none border border-line-strong bg-wash/12 px-3.5 py-2 text-xs font-bold text-team-a transition hover:bg-wash/25 cursor-pointer"
              >
                <ArrowLeft size={14} weight="bold" />
                <span>返回赛场继续/改判</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  openModal({
                    kind: 'confirm',
                    title: '开启新一轮单挑赛',
                    message: '确定要清空本场单挑排位赛果并返回大厅重新配置吗？',
                    confirmLabel: '确认重置',
                    onConfirm: async () => {
                      await sendAction('match:reset');
                    }
                  })
                }
                className="font-display inline-flex items-center gap-1.5 rounded-none border border-accent/50 bg-accent/12 px-3.5 py-2 text-xs font-bold text-heading transition hover:bg-accent hover:text-ink cursor-pointer"
              >
                <ArrowCounterClockwise size={14} weight="bold" />
                <span>开启新一轮</span>
              </button>
            </>
          ) : null}
        </div>
      </div>

      {/* Champion Highlight */}
      {champion ? (
        <div className="esports-panel-elevated rounded-none border border-warning/35 bg-surface    p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-none border border-warning/50 bg-warning/20 text-heading">
              <Trophy size={26} weight="fill" />
            </div>
            <div>
              <div className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-heading">
                CHAMPION // 本场单挑王
              </div>
              <div className="font-display text-2xl font-bold text-heading">{champion.name}</div>
            </div>
          </div>

          <div className="font-mono-num flex flex-wrap items-center gap-3 text-xs">
            <span className="rounded-none border border-line bg-black/30 px-3 py-1.5 font-bold text-heading">
              战绩：{champion.wins} 胜 {champion.losses} 负
            </span>
            <span className="rounded-none border border-line-strong bg-wash/15 px-3 py-1.5 font-bold text-positive">
              最终排位分：{champion.rating} ({champion.ratingDelta >= 0 ? `+${champion.ratingDelta}` : champion.ratingDelta})
            </span>
            <span className="rounded-none border border-line bg-black/30 px-3 py-1.5 text-heading">
              净胜回合：{champion.roundDiff >= 0 ? `+${champion.roundDiff}` : champion.roundDiff}
            </span>
          </div>
        </div>
      ) : null}

      {/* Fun Honors */}
      {duel.awards.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {duel.awards.map((aw) => (
            <div
              key={aw.id}
              className="esports-panel rounded-none border border-line p-4 space-y-1.5"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-heading">
                {aw.id === 'streakKing' ? (
                  <Fire size={14} weight="fill" />
                ) : aw.id === 'upsetKing' ? (
                  <Sparkle size={14} weight="fill" />
                ) : (
                  <Medal size={14} weight="fill" />
                )}
                <span>{aw.title}</span>
              </div>
              <div className="font-display truncate text-base font-bold text-heading">
                {aw.playerName}
              </div>
              <div className="text-[11px] text-body truncate">{aw.subtitle}</div>
              <div className="font-mono-num text-[11px] font-bold text-positive">{aw.metric}</div>
            </div>
          ))}
        </div>
      ) : null}

      {/* Final Standings */}
      <DuelStandingsTable
        standings={duel.standings}
        myPlayerId={myPlayer?.id || null}
        isHost={false}
        completed={true}
      />

      {/* Interactive Swiss Pool Diagram */}
      <DuelSwissPoolDiagram duel={duel} myPlayerId={myPlayer?.id || null} />

      {/* Round-by-Round Match History */}
      <div className="esports-panel rounded-none overflow-hidden">
        <div className="border-b border-line bg-surface px-4 py-3 sm:px-5">
          <h3 className="font-display text-sm font-bold text-heading">
            ALL ROUNDS // 各轮赛果与排位分变动明细
          </h3>
        </div>
        <div className="p-4 space-y-4">
          {rounds.map((r) => {
            const list = duel.matches
              .filter((m) => m.round === r)
              .sort((a, b) => a.orderInRound - b.orderInRound);
            return (
              <div key={r} className="space-y-2">
                <div className="font-mono-num text-xs font-bold text-body">第 {r} 轮</div>
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
                  {list.map((m) => {
                    const p1 = participantById.get(m.p1Id);
                    const p2 = m.p2Id ? participantById.get(m.p2Id) : null;
                    const p1Won = m.winnerId === m.p1Id;
                    if (m.status === 'bye') {
                      return (
                        <div
                          key={m.id}
                          className="flex items-center justify-between rounded-none border border-line bg-inset px-3 py-2 text-xs"
                        >
                          <span className="font-bold text-heading">{p1?.name}</span>
                          <span className="font-mono-num text-[11px] text-positive">
                            BYE 轮空 (+1胜)
                          </span>
                        </div>
                      );
                    }
                    return (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-2 rounded-none border border-line bg-inset px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`truncate ${
                              p1Won ? 'font-bold text-positive' : 'text-body'
                            }`}
                          >
                            {p1?.name}
                          </span>
                          <span className="font-mono-num shrink-0 rounded bg-black/50 px-1.5 py-0.5 font-bold text-heading">
                            {m.forfeit ? 'FF' : `${m.score1 ?? '-'}:${m.score2 ?? '-'}`}
                          </span>
                          <span
                            className={`truncate ${
                              m.status === 'completed' && !p1Won
                                ? 'font-bold text-positive'
                                : 'text-body'
                            }`}
                          >
                            {p2?.name}
                          </span>
                        </div>
                        <span className="font-mono-num shrink-0 text-[10px] font-bold text-positive">
                          {m.status === 'completed' ? `±${m.ratingDelta}分` : '未完赛'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Pick'Em Leaderboard */}
      <DuelPickemCard leaders={duel.pickemLeaderboard} />

      {/* Copyable Report Preview */}
      <div className="esports-panel rounded-none p-4 sm:p-5 space-y-2">
        <div className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-body">
          群战报纯文本预览（可直接复制发群汇总）
        </div>
        <pre className="font-mono-num m-0 overflow-x-auto whitespace-pre-wrap rounded-none border border-line bg-inset p-4 text-xs leading-relaxed text-heading">
          {reportText}
        </pre>
      </div>
    </section>
  );
}
