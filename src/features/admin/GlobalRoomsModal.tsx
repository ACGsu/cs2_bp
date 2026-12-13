import { useEffect } from 'react';
import {
  ArrowsClockwise,
  GlobeHemisphereWest,
  Lock,
  SignIn,
  Snowflake,
  Trash
} from '@phosphor-icons/react';
import { ModalShell } from '../../components/common/ModalShell';
import { loadPrefs } from '../../services/prefs';
import { useMatchStore } from '../../store/useMatchStore';

interface GlobalRoomsModalProps {
  onClose: () => void;
}

const PHASE_LABEL: Record<string, string> = {
  lobby: '大厅准备',
  draft: '5EPL 选人',
  veto: '地图 BP',
  duel: '1v1 单挑排位',
  summary: '对阵总览'
};

export function GlobalRoomsModal({ onClose }: GlobalRoomsModalProps) {
  const globalRooms = useMatchStore((s) => s.globalRooms);
  const loadingGlobalRooms = useMatchStore((s) => s.loadingGlobalRooms);
  const currentRoomId = useMatchStore((s) => s.roomId);
  const fetchGlobalRooms = useMatchStore((s) => s.fetchGlobalRooms);
  const closeGlobalRoom = useMatchStore((s) => s.closeGlobalRoom);
  const enterRoom = useMatchStore((s) => s.enterRoom);
  const openModal = useMatchStore((s) => s.openModal);

  useEffect(() => {
    void fetchGlobalRooms();
  }, [fetchGlobalRooms]);

  const handleJumpIntoRoom = async (targetRoomId: string) => {
    const prefs = loadPrefs();
    const ok = await enterRoom({
      roomId: targetRoomId,
      password: '',
      nickname: prefs.nickname || 'Admin_Referee',
      avatarColor: prefs.avatarColor || '#a855f7',
      avatarUrl: '',
      joinAsReferee: true
    });
    if (ok) {
      onClose();
    }
  };

  return (
    <ModalShell
      title="全局房间控制台"
      subtitle="实时查看所有活跃房间状态 · 支持免密空降接管或强制解散异常房间"
      wide
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            disabled={loadingGlobalRooms}
            onClick={() => void fetchGlobalRooms()}
            className="inline-flex items-center gap-1.5 rounded-none border border-line bg-wash/5 px-3.5 py-1.5 text-xs font-semibold text-heading hover:bg-wash/10 cursor-pointer disabled:opacity-50"
          >
            <ArrowsClockwise size={13} weight="bold" className={loadingGlobalRooms ? 'animate-spin' : ''} />
            <span>刷新列表</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-none bg-accent px-4 py-1.5 text-xs font-bold text-ink hover:bg-accent cursor-pointer"
          >
            关闭
          </button>
        </>
      }
    >
      {globalRooms.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-10 text-center text-xs text-body">
          <GlobeHemisphereWest size={34} className="text-muted" />
          <span>{loadingGlobalRooms ? '正在拉取服务器房间列表...' : '当前服务器上暂无活跃房间'}</span>
        </div>
      ) : (
        <div className="max-h-[58vh] space-y-2.5 overflow-y-auto pr-1">
          {globalRooms.map((rm) => {
            const isCurr = currentRoomId === rm.roomId;
            return (
              <div
                key={rm.roomId}
                className={`flex flex-col gap-3 rounded-none border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                  isCurr
                    ? 'border-line-strong bg-wash/10'
                    : 'border-line bg-inset'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num rounded bg-accent/20 px-2 py-0.5 text-xs font-bold text-heading">
                      #{rm.roomId}
                    </span>
                    <span className="font-display truncate text-sm font-bold text-heading">
                      {rm.title}
                    </span>
                    <span className="font-mono-num rounded border border-line bg-wash/5 px-1.5 py-0.5 text-[10px] text-body">
                      {PHASE_LABEL[rm.phase] || rm.phase}
                    </span>
                    {rm.roomLocked ? (
                      <span className="inline-flex items-center gap-0.5 rounded bg-warning/20 px-1.5 py-0.5 text-[10px] font-bold text-heading">
                        <Lock size={10} weight="fill" />
                        锁定
                      </span>
                    ) : null}
                    {rm.frozen ? (
                      <span className="inline-flex items-center gap-0.5 rounded bg-warning/20 px-1.5 py-0.5 text-[10px] font-bold text-heading">
                        <Snowflake size={10} weight="fill" />
                        冻结
                      </span>
                    ) : null}
                  </div>
                  <div className="font-mono-num text-[11px] text-body">
                    {rm.seriesFormat ? `[${rm.seriesFormat}] · ` : ''}参赛 {rm.playerCount}/
                    {rm.maxPlayers || 10} · 在线 {rm.onlineCount} 人 · 观战 {rm.spectatorCount}{' '}
                    人 · 裁判 {rm.adminCount} 人
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {isCurr ? (
                    <span className="font-mono-num rounded-none border border-line-strong bg-wash/20 px-2.5 py-1.5 text-[11px] font-bold text-signal">
                      当前所在
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleJumpIntoRoom(rm.roomId)}
                      className="inline-flex items-center gap-1 rounded-none bg-signal px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-signal cursor-pointer"
                    >
                      <SignIn size={13} weight="bold" />
                      <span>空降接管</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      openModal({
                        kind: 'confirm',
                        title: `强制解散房间 #${rm.roomId}`,
                        message: `确定要强制解散房间 #${rm.roomId}（${rm.title}）吗？所有在线成员将被立即移出并销毁房间数据。`,
                        confirmLabel: '确认解散',
                        danger: true,
                        onConfirm: async () => {
                          await closeGlobalRoom(rm.roomId);
                        }
                      })
                    }
                    className="end-delete inline-flex items-center gap-1 rounded-none border border-warning/40 bg-warning/12 px-2.5 py-1.5 text-xs font-semibold text-heading transition hover:bg-warning hover:text-ink cursor-pointer"
                  >
                    <Trash size={13} weight="bold" />
                    <span>解散</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
}
