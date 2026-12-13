import { useState, type FormEvent } from 'react';
import { ROLES, canManageRoom, isMatchStarted } from '../../constants/game';
import { useMatchStore } from '../../store/useMatchStore';
import type { Player } from '../../types/match';
import { ModalShell } from '../common/ModalShell';

interface PlayerModalProps {
  player: Player | null;
  onClose: () => void;
}

export function PlayerModal({ player, onClose }: PlayerModalProps) {
  const serverState = useMatchStore((s) => s.serverState);
  const userId = useMatchStore((s) => s.userId);
  const isAdmin = useMatchStore((s) => s.isAdmin);
  const sendAction = useMatchStore((s) => s.sendAction);

  const isEdit = Boolean(player);
  const isHost = canManageRoom(serverState, userId, isAdmin);
  const isOwner = Boolean(player?.ownerUserId && player.ownerUserId === userId);
  const isUnclaimed = !player || !player.ownerUserId;
  const draftLocked = isMatchStarted(serverState);
  const canEditElo = !draftLocked && (isOwner || (isHost && isUnclaimed));

  const [name, setName] = useState(player?.name || '');
  const [elo, setElo] = useState(player ? String(player.elo) : '2100');
  const [role, setRole] = useState(player?.role || ROLES[0]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('玩家 ID 不能为空');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        name: trimmed,
        role
      };
      if (canEditElo) {
        payload.elo = elo;
      }
      if (isEdit && player) {
        payload.playerId = player.id;
      }
      const res = await sendAction(isEdit ? 'player:edit' : 'player:add', payload);
      if (res.ok) {
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      title={isEdit ? '编辑队员信息' : '添加参赛队员'}
      subtitle={isEdit ? `槽位编号 ${player?.id}` : '添加后将在所有客户端实时同步'}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-none border border-line bg-wash/5 px-3.5 py-1.5 text-xs font-semibold text-heading transition hover:bg-wash/10  cursor-pointer"
          >
            取消
          </button>
          <button
            type="submit"
            form="player-modal-form"
            disabled={submitting}
            className="rounded-none bg-accent px-4 py-1.5 text-xs font-bold text-ink transition hover:bg-accent  cursor-pointer disabled:opacity-50"
          >
            {isEdit ? '保存更改' : '确认添加'}
          </button>
        </>
      }
    >
      <form id="player-modal-form" onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div>
          <label
            htmlFor="modal-player-name"
            className="font-mono-num mb-1.5 block text-[11px] font-semibold tracking-wider text-body"
          >
            PLAYER ID / 游戏昵称
          </label>
          <input
            id="modal-player-name"
            type="text"
            required
            maxLength={24}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="输入游戏 ID"
            className="w-full rounded-none border border-line bg-inset px-3 py-2 text-sm text-heading placeholder-muted outline-none transition focus:border-accent"
          />
          {error ? <p className="mt-1 text-xs text-heading">{error}</p> : null}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="modal-player-elo"
              className="font-mono-num mb-1.5 block text-[11px] font-semibold tracking-wider text-body"
            >
              {canEditElo
                ? '5E ELO 分数'
                : draftLocked
                ? '5E ELO (开赛后已锁定)'
                : '5E ELO (仅选手本人可改)'}
            </label>
            <input
              id="modal-player-elo"
              type="number"
              min={500}
              max={4000}
              disabled={!canEditElo}
              value={elo}
              onChange={(e) => setElo(e.target.value)}
              className="font-mono-num w-full rounded-none border border-line bg-inset px-3 py-2 text-sm text-heading outline-none transition focus:border-accent disabled:opacity-50"
            />
          </div>

          <div>
            <label
              htmlFor="modal-player-role"
              className="font-mono-num mb-1.5 block text-[11px] font-semibold tracking-wider text-body"
            >
              擅长位置
            </label>
            <select
              id="modal-player-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded-none border border-line bg-inset px-3 py-2 text-sm text-heading outline-none transition focus:border-accent"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>
      </form>
    </ModalShell>
  );
}
