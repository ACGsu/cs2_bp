import { useState } from 'react';
import {
  ArrowCounterClockwise,
  ArrowsLeftRight,
  Clock,
  Coins,
  MapTrifold,
  Play,
  Snowflake,
  Trash
} from '@phosphor-icons/react';
import {
  getDeciderMapNum,
  getPlayer,
  getSeriesFormat,
  getTeamName,
  isDuelFormat
} from '../../constants/game';
import { getMapMeta } from '../../constants/maps';
import { useMatchStore } from '../../store/useMatchStore';
import type { PublicRoomState, SideChoice } from '../../types/match';

interface AdminMatchTabProps {
  state: PublicRoomState;
}

export function AdminMatchTab({ state }: AdminMatchTabProps) {
  const timerSec = useMatchStore((s) => s.timerSec);
  const vetoTimerSec = useMatchStore((s) => s.vetoTimerSec);
  const sendAction = useMatchStore((s) => s.sendAction);
  const openModal = useMatchStore((s) => s.openModal);
  const pushToast = useMatchStore((s) => s.pushToast);

  const seriesFormat = getSeriesFormat(state);
  const isDuelMode = isDuelFormat(state);
  const deciderMapNum = getDeciderMapNum(state);

  const [freezeReason, setFreezeReason] = useState(state.adminControl.frozenReason || '');
  const [swapAId, setSwapAId] = useState('');
  const [swapBId, setSwapBId] = useState('');

  const [replaceTarget, setReplaceTarget] = useState('');
  const [replaceNewMapId, setReplaceNewMapId] = useState(state.activeMapIds[0] || '');

  const handleToggleFreeze = async () => {
    await sendAction('admin:toggleFreeze', {
      frozen: !state.adminControl.frozen,
      reason: freezeReason.trim()
    });
  };

  const handleSwapPlayers = async () => {
    if (!swapAId || !swapBId) {
      pushToast('请分别选择 A 队和 B 队的一名队员', 'warn');
      return;
    }
    const res = await sendAction('admin:draftSwapPlayers', {
      playerAId: swapAId,
      playerBId: swapBId
    });
    if (res.ok) {
      setSwapAId('');
      setSwapBId('');
    }
  };

  const handleReplaceMap = async () => {
    if (!replaceTarget || !replaceNewMapId) {
      pushToast('请选择要调整的 BP 槽位与目标地图', 'warn');
      return;
    }
    const [targetType, idxStr] = replaceTarget.split(':');
    await sendAction('admin:vetoReplaceMap', {
      targetType,
      targetIndex: Number.parseInt(idxStr || '0', 10),
      newMapId: replaceNewMapId
    });
  };

  return (
    <div className="space-y-4">
      {/* Tactical Freeze */}
      <div
        className={`rounded-none border p-3.5 space-y-2.5 ${
          state.adminControl.frozen
            ? 'border-warning/50 bg-warning/10'
            : 'border-line bg-inset'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-heading">
              战术冻结：{state.adminControl.frozen ? '已冻结（队长操作已锁定）' : '正常运行中'}
            </div>
            <div className="text-[11px] text-body">
              冻结时自动暂停倒计时，仅管理员可继续代操或调整
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleToggleFreeze()}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-none px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              state.adminControl.frozen
                ? 'bg-positive text-ink hover:bg-positive'
                : 'border border-warning/50 bg-warning/20 text-heading hover:bg-warning hover:text-ink'
            }`}
          >
            {state.adminControl.frozen ? <Play size={13} weight="fill" /> : <Snowflake size={13} weight="fill" />}
            <span>{state.adminControl.frozen ? '解除冻结' : '冻结流程'}</span>
          </button>
        </div>

        {!state.adminControl.frozen ? (
          <input
            type="text"
            maxLength={80}
            value={freezeReason}
            onChange={(e) => setFreezeReason(e.target.value)}
            placeholder="可选：冻结原因（例如：等待队员重连）"
            className="w-full rounded-none border border-line bg-surface px-2.5 py-1.5 text-xs text-heading placeholder-muted outline-none focus:border-warning"
          />
        ) : null}
      </div>

      {/* Tiered Resets */}
      <div className="rounded-none border border-line bg-inset p-3.5 space-y-2.5">
        <div className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-body">
          {isDuelMode ? '1v1 赛程与重置控制' : '分级重置控制'}
        </div>
        {isDuelMode ? (
          <div className="space-y-2">
            <div className="text-[11px] leading-relaxed text-body">
              1v1 模式下可直接在三舞台卡片与对局记录中执行：确认/改判比分、撤销当前轮对局、弃权判负 (FF) 及选手退赛处理。
            </div>
            <button
              type="button"
              onClick={() =>
                openModal({
                  kind: 'confirm',
                  title: '重置整局 1v1 排位赛',
                  message: '将清空当前单挑轮次、比分与排位榜并退回大厅（保留成员名单）。',
                  confirmLabel: '重置整局',
                  danger: true,
                  onConfirm: async () => {
                    await sendAction('match:reset');
                  }
                })
              }
              className="end-delete inline-flex w-full items-center justify-center gap-1 rounded-none border border-warning/45 bg-warning/12 px-2.5 py-2 text-[11px] font-bold text-heading hover:bg-warning/25 cursor-pointer"
            >
              <Trash size={13} weight="bold" />
              <span>重置整局 1v1 排位并退回大厅</span>
            </button>
          </div>
        ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button
            type="button"
            disabled={state.players.length !== 10}
            onClick={() =>
              openModal({
                kind: 'confirm',
                title: '仅重置 5EPL 选人',
                message: '将保留当前 10 名队员与双队长，清空选人与后续 BP 并重新开始蛇形选人。',
                confirmLabel: '仅重选人',
                danger: true,
                onConfirm: async () => {
                  await sendAction('admin:resetDraftOnly');
                }
              })
            }
            className="inline-flex items-center justify-center gap-1 rounded-none border border-line-strong bg-wash/10 px-2.5 py-2 text-[11px] font-bold text-team-a hover:bg-wash/20 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ArrowCounterClockwise size={13} weight="bold" />
            <span>仅重开选人</span>
          </button>

          <button
            type="button"
            disabled={!state.draft.completed}
            onClick={() =>
              openModal({
                kind: 'confirm',
                title: `仅重置 ${seriesFormat} 地图 BP`,
                message: '将保留当前分好的 5v5 阵容与 Pick\'Em，仅清空 Ban/Pick 记录重选地图。',
                confirmLabel: '仅重 BP',
                danger: true,
                onConfirm: async () => {
                  await sendAction('admin:resetVetoOnly');
                }
              })
            }
            className="inline-flex items-center justify-center gap-1 rounded-none border border-warning/35 bg-warning/10 px-2.5 py-2 text-[11px] font-bold text-heading hover:bg-warning/20 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <MapTrifold size={13} weight="bold" />
            <span>仅重开 BP</span>
          </button>

          <button
            type="button"
            onClick={() =>
              openModal({
                kind: 'confirm',
                title: '重置整局对阵',
                message: '将清空选人、BP、抛硬币、竞猜与战报并退回大厅（保留成员列表）。',
                confirmLabel: '重置整局',
                danger: true,
                onConfirm: async () => {
                  await sendAction('match:reset');
                }
              })
            }
            className="end-delete inline-flex items-center justify-center gap-1 rounded-none border border-warning/45 bg-warning/12 px-2.5 py-2 text-[11px] font-bold text-heading hover:bg-warning/25 cursor-pointer"
          >
            <Trash size={13} weight="bold" />
            <span>重置整局</span>
          </button>
        </div>
        )}
      </div>

      {/* First Pick / Veto Order Override */}
      {!isDuelMode ? (
      <div className="rounded-none border border-line bg-inset p-3.5 space-y-2.5">
        <div className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-body">
          先手裁决与硬币重抛
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={state.draft.started}
            onClick={() =>
              void sendAction('admin:forceOrder', {
                firstPickTeam: state.room.firstPickTeam === 'A' ? 'B' : 'A'
              })
            }
            className="inline-flex items-center justify-center gap-1 rounded-none border border-line bg-wash/5 px-2.5 py-1.5 text-[11px] font-semibold text-heading hover:bg-wash/12 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ArrowsLeftRight size={12} />
            <span>选人先手：{state.room.firstPickTeam}</span>
          </button>
          <button
            type="button"
            disabled={state.veto.started}
            onClick={() =>
              void sendAction('admin:forceOrder', {
                firstVetoTeam: state.room.firstVetoTeam === 'A' ? 'B' : 'A'
              })
            }
            className="inline-flex items-center justify-center gap-1 rounded-none border border-line bg-wash/5 px-2.5 py-1.5 text-[11px] font-semibold text-heading hover:bg-wash/12 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ArrowsLeftRight size={12} />
            <span>BP 先手：{state.room.firstVetoTeam}</span>
          </button>
        </div>
        <button
          type="button"
          disabled={state.draft.started || state.veto.started}
          onClick={() => void sendAction('admin:forceOrder', { reflipCoin: true })}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-none border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-heading hover:border-warning/40 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          <Coins size={13} weight="fill" />
          <span>裁判强制重抛硬币</span>
        </button>
      </div>
      ) : null}

      {/* Draft Controls */}
      {state.draft.started ? (
        <div className="rounded-none border border-line-strong bg-inset p-3.5 space-y-3">
          <div className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-team-a">
            5EPL 选人精细干涉
          </div>

          {!state.draft.completed ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-body">
                <span className="inline-flex items-center gap-1">
                  <Clock size={12} />
                  <span>调整选人倒计时（当前 {timerSec}s）</span>
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void sendAction('admin:setTimer', {
                      seconds: Math.min(120, timerSec + 15)
                    })
                  }
                  className="rounded-none border border-line bg-wash/5 py-1 text-xs font-bold text-heading hover:bg-wash/12 cursor-pointer"
                >
                  +15 秒
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void sendAction('admin:setTimer', {
                      seconds: Math.min(120, timerSec + 30)
                    })
                  }
                  className="rounded-none border border-line bg-wash/5 py-1 text-xs font-bold text-heading hover:bg-wash/12 cursor-pointer"
                >
                  +30 秒
                </button>
                <button
                  type="button"
                  onClick={() => void sendAction('admin:setTimer', { seconds: 30 })}
                  className="rounded-none border border-line bg-wash/5 py-1 text-xs font-bold text-body hover:bg-wash/12 cursor-pointer"
                >
                  重置 30s
                </button>
              </div>
            </div>
          ) : null}

          {/* Swap Players Between Team A & B */}
          <div className="space-y-2 border-t border-line pt-2.5">
            <div className="text-[11px] font-semibold text-body">选后互换双队指定队员</div>
            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="选择 A 队队员"
                value={swapAId}
                onChange={(e) => setSwapAId(e.target.value)}
                className="rounded-none border border-line-strong bg-surface px-2 py-1.5 text-xs text-heading outline-none"
              >
                <option value="">A 队队员...</option>
                {state.draft.teamA.map((id) => {
                  const p = getPlayer(state, id);
                  return p ? (
                    <option key={id} value={id}>
                      {p.name} ({p.elo})
                    </option>
                  ) : null;
                })}
              </select>

              <select
                aria-label="选择 B 队队员"
                value={swapBId}
                onChange={(e) => setSwapBId(e.target.value)}
                className="rounded-none border border-warning/25 bg-surface px-2 py-1.5 text-xs text-heading outline-none"
              >
                <option value="">B 队队员...</option>
                {state.draft.teamB.map((id) => {
                  const p = getPlayer(state, id);
                  return p ? (
                    <option key={id} value={id}>
                      {p.name} ({p.elo})
                    </option>
                  ) : null;
                })}
              </select>
            </div>
            <button
              type="button"
              onClick={() => void handleSwapPlayers()}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-none border border-line bg-wash/6 py-1.5 text-xs font-bold text-heading hover:bg-wash/14 cursor-pointer"
            >
              <ArrowsLeftRight size={13} weight="bold" />
              <span>互换这两名队员</span>
            </button>
          </div>

          {/* Draft Timeline Rollback */}
          {state.draft.history.length > 0 ? (
            <div className="space-y-1.5 border-t border-line pt-2.5">
              <div className="text-[11px] font-semibold text-body">选人时间线指定步回滚</div>
              <div className="max-h-40 space-y-1 overflow-y-auto pr-1">
                {state.draft.history.map((h, idx) => {
                  const p = getPlayer(state, h.playerId);
                  return (
                    <div
                      key={`${h.step}-${h.playerId}`}
                      className="flex items-center justify-between gap-2 rounded-none border border-line bg-surface px-2.5 py-1 text-[11px]"
                    >
                      <span className="truncate text-heading">
                        #{h.step} {getTeamName(state, h.team)} → {p ? p.name : h.playerId}
                      </span>
                      <button
                        type="button"
                        onClick={() => void sendAction('admin:draftRollback', { stepIndex: idx })}
                        className="shrink-0 rounded border border-warning/35 bg-warning/12 px-2 py-0.5 text-[10px] font-bold text-heading hover:bg-warning hover:text-ink cursor-pointer"
                      >
                        退回此步前
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Veto Controls */}
      {state.veto.started ? (
        <div className="rounded-none border border-accent/30 bg-inset p-3.5 space-y-3">
          <div className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-heading">
            {seriesFormat} 地图 BP 精细干涉
          </div>

          {!state.veto.completed ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-body">
                <span className="inline-flex items-center gap-1">
                  <Clock size={12} />
                  <span>调整 BP 倒计时（当前 {vetoTimerSec}s）</span>
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void sendAction('admin:setTimer', {
                      scope: 'veto',
                      seconds: Math.min(120, vetoTimerSec + 15)
                    })
                  }
                  className="rounded-none border border-line bg-wash/5 py-1 text-xs font-bold text-heading hover:bg-wash/12 cursor-pointer"
                >
                  +15 秒
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void sendAction('admin:setTimer', {
                      scope: 'veto',
                      seconds: Math.min(120, vetoTimerSec + 30)
                    })
                  }
                  className="rounded-none border border-line bg-wash/5 py-1 text-xs font-bold text-heading hover:bg-wash/12 cursor-pointer"
                >
                  +30 秒
                </button>
                <button
                  type="button"
                  onClick={() => void sendAction('admin:setTimer', { scope: 'veto', seconds: 30 })}
                  className="rounded-none border border-line bg-wash/5 py-1 text-xs font-bold text-body hover:bg-wash/12 cursor-pointer"
                >
                  重置 30s
                </button>
              </div>
            </div>
          ) : null}

          {/* Override Picked Map Sides */}
          {state.veto.picks.length > 0 ? (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-body">直接改判已选图 CT/T 选边</div>
              <div className="space-y-1.5">
                {state.veto.picks.map((pick) => {
                  const m = getMapMeta(pick.mapId);
                  return (
                    <div
                      key={pick.mapNum}
                      className="flex items-center justify-between gap-2 rounded-none border border-line bg-surface px-2.5 py-1.5 text-xs"
                    >
                      <div className="min-w-0 truncate">
                        <span className="font-mono-num font-bold text-positive">
                          MAP {pick.mapNum}
                        </span>{' '}
                        <span className="text-heading">{m ? m.name : pick.mapId}</span>
                        <span className="text-[10px] text-body">
                          {' '}
                          ({getTeamName(state, pick.sidePicker)}选边)
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {(['CT', 'T'] as const satisfies readonly SideChoice[]).map((side) => (
                          <button
                            key={side}
                            type="button"
                            onClick={() =>
                              void sendAction('admin:vetoOverrideSide', {
                                mapNum: pick.mapNum,
                                side
                              })
                            }
                            className={`rounded px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                              pick.side === side
                                ? side === 'CT'
                                  ? 'bg-team-a text-ink'
                                  : 'bg-warning text-ink'
                                : 'bg-wash/8 text-body hover:bg-wash/15'
                            }`}
                          >
                            {side}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Replace Map in Ban / Pick / Decider */}
          {state.veto.bans.length > 0 || state.veto.picks.length > 0 || state.veto.decider ? (
            <div className="space-y-2 border-t border-line pt-2.5">
              <div className="text-[11px] font-semibold text-body">
                直接替换/互换 BP 地图（确保七图无重）
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  aria-label="选择目标 BP 槽位"
                  value={replaceTarget}
                  onChange={(e) => setReplaceTarget(e.target.value)}
                  className="rounded-none border border-line bg-surface px-2 py-1.5 text-xs text-heading outline-none"
                >
                  <option value="">选择 BP 槽位...</option>
                  {state.veto.bans.map((b, idx) => (
                    <option key={`BAN:${idx}`} value={`BAN:${idx}`}>
                      BAN {idx + 1}: {getMapMeta(b.mapId)?.name || b.mapId}
                    </option>
                  ))}
                  {state.veto.picks.map((p, idx) => (
                    <option key={`PICK:${idx}`} value={`PICK:${idx}`}>
                      MAP {p.mapNum}: {getMapMeta(p.mapId)?.name || p.mapId}
                    </option>
                  ))}
                  {state.veto.decider ? (
                    <option value="DECIDER:0">
                      MAP {deciderMapNum}: {getMapMeta(state.veto.decider.mapId)?.name || state.veto.decider.mapId}
                    </option>
                  ) : null}
                </select>

                <select
                  aria-label="选择替换地图"
                  value={replaceNewMapId}
                  onChange={(e) => setReplaceNewMapId(e.target.value)}
                  className="rounded-none border border-line bg-surface px-2 py-1.5 text-xs text-heading outline-none"
                >
                  {state.activeMapIds.map((id) => (
                    <option key={id} value={id}>
                      {getMapMeta(id)?.name || id}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => void handleReplaceMap()}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-none border border-accent/45 bg-accent/15 py-1.5 text-xs font-bold text-heading hover:bg-accent hover:text-ink cursor-pointer"
              >
                <MapTrifold size={13} weight="bold" />
                <span>应用地图调整</span>
              </button>
            </div>
          ) : null}

          {/* Veto Timeline Rollback */}
          {state.veto.history.length > 0 || state.veto.awaitingSide ? (
            <div className="space-y-1.5 border-t border-line pt-2.5">
              <div className="text-[11px] font-semibold text-body">BP 历史精准回滚</div>
              <div className="max-h-40 space-y-1 overflow-y-auto pr-1">
                {state.veto.history.map((h, idx) => {
                  const m = getMapMeta(h.mapId);
                  return (
                    <div
                      key={`${h.type}-${h.mapId}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-none border border-line bg-surface px-2.5 py-1 text-[11px]"
                    >
                      <span className="truncate text-heading">
                        #{idx + 1} {h.type} {m ? m.name : h.mapId}
                      </span>
                      <button
                        type="button"
                        onClick={() => void sendAction('admin:vetoRollback', { stepIndex: idx })}
                        className="shrink-0 rounded border border-warning/35 bg-warning/12 px-2 py-0.5 text-[10px] font-bold text-heading hover:bg-warning hover:text-ink cursor-pointer"
                      >
                        退回此步前
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
