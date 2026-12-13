import { useState, type FormEvent } from 'react';
import {
  ArrowCounterClockwise,
  ArrowsClockwise,
  Check,
  Copy,
  Crown,
  Eye,
  Key,
  LinkSimple,
  Lock,
  LockOpen,
  Prohibit,
  SignIn,
  UserMinus,
  UserPlus,
  UserSwitch
} from '@phosphor-icons/react';
import { Avatar } from '../../components/common/Avatar';
import { StatusDot } from '../../components/common/StatusDot';
import { getMaxPlayers, isDuelFormat, isMatchStarted } from '../../constants/game';
import { copyToClipboard } from '../../services/export';
import { useMatchStore } from '../../store/useMatchStore';
import type { PublicRoomState } from '../../types/match';

interface AdminMembersTabProps {
  state: PublicRoomState;
  userId: string | null;
}

export function AdminMembersTab({ state, userId }: AdminMembersTabProps) {
  const sendAction = useMatchStore((s) => s.sendAction);
  const openModal = useMatchStore((s) => s.openModal);
  const pushToast = useMatchStore((s) => s.pushToast);
  const updateRoomPassword = useMatchStore((s) => s.updateRoomPassword);
  const createRoomInvite = useMatchStore((s) => s.createRoomInvite);

  const [newPassword, setNewPassword] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  const [inviteTargetId, setInviteTargetId] = useState('');
  const [inviteTtl, setInviteTtl] = useState(15);
  const [inviteUses, setInviteUses] = useState(1);
  const [generatedInviteUrl, setGeneratedInviteUrl] = useState('');
  const [creatingInvite, setCreatingInvite] = useState(false);

  const [subPlayerId, setSubPlayerId] = useState('');
  const [subSpecId, setSubSpecId] = useState('');

  const [kickReason, setKickReason] = useState('');

  const myPlayer = state.players.find((p) => p.ownerUserId === userId) || null;
  const unownedSlots = state.players.filter((p) => !p.ownerUserId);
  const maxPlayers = getMaxPlayers(state);
  const isDuelMode = isDuelFormat(state);
  const matchStarted = isMatchStarted(state);

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newPassword.trim();
    if (trimmed.length < 4 || trimmed.length > 64) {
      pushToast('新密码长度需为 4~64 位', 'warn');
      return;
    }
    setSavingPass(true);
    try {
      const ok = await updateRoomPassword(trimmed);
      if (ok) setNewPassword('');
    } finally {
      setSavingPass(false);
    }
  };

  const handleGenerateInvite = async () => {
    if (creatingInvite) return;
    setCreatingInvite(true);
    try {
      const res = await createRoomInvite({
        targetPlayerId: inviteTargetId || null,
        ttlMinutes: inviteTtl,
        maxUses: inviteUses
      });
      if (res?.token) {
        const url = `${window.location.origin}/?room=${encodeURIComponent(state.roomId)}&invite=${encodeURIComponent(res.token)}`;
        setGeneratedInviteUrl(url);
        const copied = await copyToClipboard(url);
        pushToast(
          copied ? '已生成免密直通邀请链接并复制到剪贴板' : '已生成免密直通邀请链接',
          'success'
        );
      }
    } finally {
      setCreatingInvite(false);
    }
  };

  const handleSubstitute = async () => {
    if (!subPlayerId || !subSpecId) {
      pushToast('请选择要被替换的场上队员与观战替补成员', 'warn');
      return;
    }
    const res = await sendAction('admin:substitutePlayer', {
      playerId: subPlayerId,
      spectatorUserId: subSpecId
    });
    if (res.ok) {
      setSubPlayerId('');
      setSubSpecId('');
    }
  };

  return (
    <div className="space-y-4">
      {/* Seat & Room Lock Card */}
      <div className="rounded-none border border-line bg-inset p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-heading">
              当前席位：{myPlayer ? `参赛席 (${myPlayer.name})` : `独立裁判席（不占 ${maxPlayers} 人坑）`}
            </div>
            <div className="text-[11px] text-body">
              {myPlayer ? '可随时退回裁判席腾出比赛名额' : '人手不足时可一键下场占座参战'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void sendAction('admin:toggleSeat')}
            className="inline-flex items-center gap-1.5 rounded-none border border-line-strong bg-wash/15 px-3 py-1.5 text-xs font-bold text-heading transition hover:bg-signal hover:text-ink cursor-pointer"
          >
            <UserSwitch size={14} weight="bold" />
            <span>{myPlayer ? '退回裁判席' : '下场参战'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          <div>
            <div className="text-xs font-bold text-heading">
              房间准入锁：{state.adminControl.roomLocked ? '已锁定（拒绝新成员）' : '开放加入'}
            </div>
            <div className="text-[11px] text-body">
              锁定后已入房成员断线重连与免密直通邀请不受影响
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              void sendAction('admin:toggleRoomLock', {
                locked: !state.adminControl.roomLocked
              })
            }
            className={`inline-flex items-center gap-1.5 rounded-none border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              state.adminControl.roomLocked
                ? 'border-line-strong bg-wash/15 text-positive hover:bg-wash/25'
                : 'border-warning/45 bg-warning/15 text-heading hover:bg-warning/25'
            }`}
          >
            {state.adminControl.roomLocked ? (
              <>
                <LockOpen size={14} weight="bold" />
                <span>解锁房间</span>
              </>
            ) : (
              <>
                <Lock size={14} weight="bold" />
                <span>锁定房间</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Reset Room Password & Direct Invite */}
      <div className="rounded-none border border-line bg-inset p-3.5 space-y-3">
        <div className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-body">
          密码重置与免密直通邀请
        </div>

        <form onSubmit={(e) => void handlePasswordSubmit(e)} className="flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              maxLength={64}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="输入新房间密码 (4~64 位)"
              className="font-mono-num w-full rounded-none border border-line bg-surface px-3 py-1.5 text-xs text-heading placeholder-muted outline-none focus:border-line-strong"
            />
          </div>
          <button
            type="submit"
            disabled={savingPass}
            className="inline-flex items-center gap-1 rounded-none border border-line bg-wash/8 px-3 py-1.5 text-xs font-semibold text-heading transition hover:bg-wash/15 cursor-pointer disabled:opacity-50"
          >
            <Key size={13} weight="bold" />
            <span>重置密码</span>
          </button>
        </form>

        <div className="space-y-2 border-t border-line pt-3">
          <div className="grid grid-cols-3 gap-2">
            <select
              aria-label="定向邀请绑定槽位"
              value={inviteTargetId}
              onChange={(e) => setInviteTargetId(e.target.value)}
              className="col-span-3 rounded-none border border-line bg-surface px-2.5 py-1.5 text-xs text-heading outline-none focus:border-line-strong sm:col-span-1"
            >
              <option value="">不限槽位（通用直通）</option>
              {unownedSlots.map((p) => (
                <option key={p.id} value={p.id}>
                  绑定：{p.name}
                </option>
              ))}
            </select>

            <select
              aria-label="邀请有效期"
              value={inviteTtl}
              onChange={(e) => setInviteTtl(Number(e.target.value))}
              className="rounded-none border border-line bg-surface px-2 py-1.5 text-xs text-heading outline-none"
            >
              <option value={5}>5 分钟有效</option>
              <option value={15}>15 分钟有效</option>
              <option value={30}>30 分钟有效</option>
              <option value={60}>60 分钟有效</option>
            </select>

            <select
              aria-label="邀请可用次数"
              value={inviteUses}
              onChange={(e) => setInviteUses(Number(e.target.value))}
              className="rounded-none border border-line bg-surface px-2 py-1.5 text-xs text-heading outline-none"
            >
              <option value={1}>限用 1 次</option>
              <option value={3}>限用 3 次</option>
              <option value={5}>限用 5 次</option>
              <option value={10}>限用 10 次</option>
            </select>
          </div>

          <button
            type="button"
            disabled={creatingInvite}
            onClick={() => void handleGenerateInvite()}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-none bg-accent/18 border border-accent/50 px-3 py-1.5 text-xs font-bold text-heading transition hover:bg-accent hover:text-ink cursor-pointer disabled:opacity-50"
          >
            <LinkSimple size={14} weight="bold" />
            <span>生成免密直通邀请链接</span>
          </button>

          {generatedInviteUrl ? (
            <div className="flex items-center gap-2 rounded-none border border-line-strong bg-wash/10 px-2.5 py-1.5">
              <input
                type="text"
                readOnly
                value={generatedInviteUrl}
                aria-label="免密邀请直通链接"
                className="font-mono-num min-w-0 flex-1 bg-transparent text-[11px] text-positive outline-none"
              />
              <button
                type="button"
                onClick={async () => {
                  const ok = await copyToClipboard(generatedInviteUrl);
                  pushToast(ok ? '已复制直通链接' : '复制失败', ok ? 'success' : 'error');
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded bg-wash/20 px-2 py-1 text-[10px] font-bold text-positive hover:bg-wash/35 cursor-pointer"
              >
                <Copy size={11} weight="bold" />
                <span>复制</span>
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Mid-Match Substitution */}
      {state.players.length > 0 && state.spectators.length > 0 ? (
        <div className="rounded-none border border-line-strong bg-wash/[0.05] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-team-a">
              赛中热替补（保留选人与 BP 进度）
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <select
              aria-label="选择场上被替换席位"
              value={subPlayerId}
              onChange={(e) => setSubPlayerId(e.target.value)}
              className="rounded-none border border-line bg-surface px-2.5 py-1.5 text-xs text-heading outline-none"
            >
              <option value="">选择场上待替席位...</option>
              {state.players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.ownerUserId ? (p.online ? '在线' : '离线') : '空位'})
                </option>
              ))}
            </select>

            <select
              aria-label="选择观战席替补成员"
              value={subSpecId}
              onChange={(e) => setSubSpecId(e.target.value)}
              className="rounded-none border border-line bg-surface px-2.5 py-1.5 text-xs text-heading outline-none"
            >
              <option value="">选择观战替补...</option>
              {state.spectators.map((sp) => (
                <option key={sp.userId} value={sp.userId}>
                  {sp.name} ({sp.online ? '在线' : '离线'})
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => void handleSubstitute()}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-none bg-wash/20 border border-line-strong px-3 py-1.5 text-xs font-bold text-heading transition hover:bg-team-a hover:text-ink cursor-pointer"
          >
            <ArrowsClockwise size={14} weight="bold" />
            <span>执行热替补顶替</span>
          </button>
        </div>
      ) : null}

      {/* Kick Reason Input */}
      <div className="rounded-none border border-line bg-inset px-3 py-2">
        <input
          type="text"
          maxLength={80}
          value={kickReason}
          onChange={(e) => setKickReason(e.target.value)}
          placeholder="可选：填写踢出/封禁原因（用于提示被移出方并写入审计日志）"
          className="w-full bg-transparent text-xs text-heading placeholder-muted outline-none"
        />
      </div>

      {/* Players Enforcement List */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-body">
          <span>参赛队员强制管理 ({state.players.length}/{maxPlayers})</span>
          {userId && state.hostUserId !== userId ? (
            <button
              type="button"
              onClick={() => void sendAction('admin:transferHost', { targetUserId: userId })}
              className="inline-flex items-center gap-1 rounded-none border border-line-strong bg-wash/15 px-2 py-0.5 text-[11px] font-semibold text-signal hover:bg-wash/30 cursor-pointer"
            >
              <Crown size={11} weight="fill" />
              <span>接管房主权</span>
            </button>
          ) : null}
        </div>

        {state.players.length === 0 ? (
          <div className="rounded-none border border-dashed border-line py-5 text-center text-xs text-muted">
            当前暂无参赛席位成员
          </div>
        ) : (
          <div className="space-y-2">
            {state.players.map((p) => {
              const isHostUser = Boolean(p.ownerUserId && p.ownerUserId === state.hostUserId);
              const isAdminOwner = Boolean(p.ownerUserId && state.adminUserIds?.includes(p.ownerUserId));
              const isCapA = state.captains.A === p.id;
              const isCapB = state.captains.B === p.id;

              return (
                <div
                  key={p.id}
                  className="rounded-none border border-line bg-inset p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <StatusDot status={p.online ? 'online' : 'offline'} />
                      <Avatar name={p.name} color={p.color} avatarUrl={p.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="truncate text-xs font-bold text-heading">{p.name}</span>
                          {isCapA ? (
                            <span className="rounded bg-wash/20 px-1 text-[9px] font-bold text-team-a">
                              CAP A
                            </span>
                          ) : null}
                          {isCapB ? (
                            <span className="rounded bg-warning/20 px-1 text-[9px] font-bold text-heading">
                              CAP B
                            </span>
                          ) : null}
                          {isHostUser ? (
                            <span className="rounded bg-accent/20 px-1 text-[9px] font-bold text-heading">
                              房主
                            </span>
                          ) : null}
                          {!p.ownerUserId ? (
                            <span className="rounded bg-wash/8 px-1 text-[9px] text-body">
                              未认领
                            </span>
                          ) : null}
                        </div>
                        <div className="font-mono-num text-[10px] text-body">
                          {p.elo} ELO · {p.role}
                        </div>
                      </div>
                    </div>

                    {!isDuelMode ? (
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void sendAction('admin:setCaptain', { slot: 'A', playerId: p.id })}
                          title="设为队长 A（支持赛中热移交）"
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-bold cursor-pointer ${
                            isCapA
                              ? 'border-line-strong bg-team-a text-ink'
                              : 'border-line bg-wash/5 text-body hover:border-line-strong'
                          }`}
                        >
                          A
                        </button>
                        <button
                          type="button"
                          onClick={() => void sendAction('admin:setCaptain', { slot: 'B', playerId: p.id })}
                          title="设为队长 B（支持赛中热移交）"
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-bold cursor-pointer ${
                            isCapB
                              ? 'border-warning bg-warning text-ink'
                              : 'border-line bg-wash/5 text-body hover:border-warning/50'
                          }`}
                        >
                          B
                        </button>
                      </div>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 border-t border-line pt-2">
                    {p.ownerUserId ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            void sendAction('admin:moveToSpectator', { playerId: p.id })
                          }
                          className="inline-flex items-center gap-1 rounded border border-line bg-wash/5 px-2 py-0.5 text-[10px] text-body hover:bg-wash/10 cursor-pointer"
                        >
                          <Eye size={11} />
                          <span>移入观战</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void sendAction('admin:unbindPlayer', { playerId: p.id })}
                          className="inline-flex items-center gap-1 rounded border border-line bg-wash/5 px-2 py-0.5 text-[10px] text-body hover:bg-wash/10 cursor-pointer"
                        >
                          <ArrowCounterClockwise size={11} />
                          <span>解绑</span>
                        </button>
                        {!isHostUser ? (
                          <button
                            type="button"
                            onClick={() =>
                              void sendAction('admin:transferHost', {
                                targetUserId: p.ownerUserId
                              })
                            }
                            className="inline-flex items-center gap-1 rounded border border-line bg-wash/5 px-2 py-0.5 text-[10px] text-heading hover:bg-wash/10 cursor-pointer"
                          >
                            <Crown size={11} />
                            <span>设房主</span>
                          </button>
                        ) : null}
                      </>
                    ) : null}

                    {!isAdminOwner ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            void sendAction('admin:kickMember', {
                              targetType: 'player',
                              targetId: p.id,
                              ban: false,
                              reason: kickReason.trim()
                            })
                          }
                          className="inline-flex items-center gap-1 rounded border border-warning/35 bg-warning/10 px-2 py-0.5 text-[10px] font-semibold text-heading hover:bg-warning hover:text-ink cursor-pointer"
                        >
                          <UserMinus size={11} />
                          <span>踢出</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openModal({
                              kind: 'confirm',
                              title: '踢出并拉黑确认',
                              message: `确定要将「${p.name}」强制踢出并禁止其再次加入本房间吗？`,
                              confirmLabel: '确认封禁',
                              danger: true,
                              onConfirm: async () => {
                                await sendAction('admin:kickMember', {
                                  targetType: 'player',
                                  targetId: p.id,
                                  ban: true,
                                  reason: kickReason.trim()
                                });
                              }
                            })
                          }
                          className="inline-flex items-center gap-1 rounded border border-warning/50 bg-warning/18 px-2 py-0.5 text-[10px] font-bold text-heading hover:bg-warning hover:text-ink cursor-pointer"
                        >
                          <Prohibit size={11} />
                          <span>拉黑</span>
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Spectators List */}
      {state.spectators.length > 0 ? (
        <div className="space-y-2">
          <div className="text-xs font-bold text-body">
            观战席成员调度 ({state.spectators.length})
          </div>
          <div className="space-y-1.5">
            {state.spectators.map((sp) => (
              <div
                key={sp.userId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-none border border-line bg-inset px-3 py-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <StatusDot status={sp.online ? 'online' : 'offline'} />
                  <span className="truncate text-xs font-semibold text-heading">{sp.name}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {!matchStarted && state.players.length < maxPlayers ? (
                    <button
                      type="button"
                      onClick={() => void sendAction('admin:moveToPlayer', { userId: sp.userId })}
                      className="inline-flex items-center gap-1 rounded border border-line-strong bg-wash/12 px-2 py-0.5 text-[10px] font-bold text-positive hover:bg-wash/25 cursor-pointer"
                    >
                      <UserPlus size={11} />
                      <span>拉入参赛</span>
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() =>
                      void sendAction('admin:kickMember', {
                        targetType: 'spectator',
                        targetId: sp.userId,
                        ban: false,
                        reason: kickReason.trim()
                      })
                    }
                    className="inline-flex items-center gap-1 rounded border border-warning/35 bg-warning/10 px-2 py-0.5 text-[10px] text-heading hover:bg-warning hover:text-ink cursor-pointer"
                  >
                    <SignIn size={11} className="rotate-180" />
                    <span>踢出</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void sendAction('admin:kickMember', {
                        targetType: 'spectator',
                        targetId: sp.userId,
                        ban: true,
                        reason: kickReason.trim()
                      })
                    }
                    className="inline-flex items-center gap-1 rounded border border-warning/50 bg-warning/18 px-2 py-0.5 text-[10px] font-bold text-heading hover:bg-warning hover:text-ink cursor-pointer"
                  >
                    <Prohibit size={11} />
                    <span>拉黑</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Blacklist */}
      {state.adminControl.bannedUsers.length > 0 ? (
        <div className="space-y-2 rounded-none border border-warning/30 bg-warning/[0.05] p-3">
          <div className="font-mono-num text-[11px] font-bold text-heading">
            本房黑名单 ({state.adminControl.bannedUsers.length})
          </div>
          <div className="space-y-1.5">
            {state.adminControl.bannedUsers.map((ban) => (
              <div
                key={ban.id}
                className="flex items-center justify-between gap-2 rounded-none border border-line bg-inset px-2.5 py-1.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold text-heading">{ban.name}</div>
                  {ban.reason ? (
                    <div className="truncate text-[10px] text-body">{ban.reason}</div>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => void sendAction('admin:unbanMember', { banId: ban.id })}
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-line-strong bg-wash/12 px-2 py-0.5 text-[10px] font-bold text-positive hover:bg-wash/25 cursor-pointer"
                >
                  <Check size={11} weight="bold" />
                  <span>解封</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
