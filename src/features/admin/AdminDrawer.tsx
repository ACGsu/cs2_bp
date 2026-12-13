import { useEffect, useState } from 'react';
import {
  ArrowsClockwise,
  GlobeHemisphereWest,
  Lock,
  Megaphone,
  ShieldCheck,
  SignIn,
  SignOut,
  SlidersHorizontal,
  Snowflake,
  Trash,
  UsersThree,
  X
} from '@phosphor-icons/react';
import { loadPrefs } from '../../services/prefs';
import { useMatchStore } from '../../store/useMatchStore';
import { AdminBroadcastTab } from './AdminBroadcastTab';
import { AdminMatchTab } from './AdminMatchTab';
import { AdminMembersTab } from './AdminMembersTab';

type DrawerTab = 'members' | 'match' | 'broadcast' | 'rooms';

export function AdminDrawer() {
  const isAdmin = useMatchStore((s) => s.isAdmin);
  const adminDrawerOpen = useMatchStore((s) => s.adminDrawerOpen);
  const serverState = useMatchStore((s) => s.serverState);
  const userId = useMatchStore((s) => s.userId);
  const globalRooms = useMatchStore((s) => s.globalRooms);
  const loadingGlobalRooms = useMatchStore((s) => s.loadingGlobalRooms);

  const setAdminDrawerOpen = useMatchStore((s) => s.setAdminDrawerOpen);
  const fetchGlobalRooms = useMatchStore((s) => s.fetchGlobalRooms);
  const closeGlobalRoom = useMatchStore((s) => s.closeGlobalRoom);
  const enterRoom = useMatchStore((s) => s.enterRoom);
  const logoutAdmin = useMatchStore((s) => s.logoutAdmin);
  const openModal = useMatchStore((s) => s.openModal);

  const [activeTab, setActiveTab] = useState<DrawerTab>('members');

  useEffect(() => {
    if (adminDrawerOpen && activeTab === 'rooms') {
      void fetchGlobalRooms();
    }
  }, [adminDrawerOpen, activeTab, fetchGlobalRooms]);

  useEffect(() => {
    if (!adminDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAdminDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [adminDrawerOpen, setAdminDrawerOpen]);

  if (!isAdmin || !adminDrawerOpen || !serverState) return null;

  const tabs: Array<{ id: DrawerTab; label: string; Icon: typeof UsersThree }> = [
    { id: 'members', label: '成员准入', Icon: UsersThree },
    { id: 'match', label: '赛场干涉', Icon: SlidersHorizontal },
    { id: 'broadcast', label: '公告审计', Icon: Megaphone },
    { id: 'rooms', label: '全局房间', Icon: GlobeHemisphereWest }
  ];

  const handleJumpRoom = async (targetRoomId: string) => {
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
      setAdminDrawerOpen(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/60"
      role="dialog"
      aria-modal="true"
      aria-label="超级裁判控制台"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setAdminDrawerOpen(false);
        }
      }}
    >
      <aside className="drawer-enter esports-panel-elevated flex h-full w-full max-w-[460px] flex-col border-l border-line-strong bg-surface">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-line bg-canvas px-4 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="admin-badge-glow inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-none border border-line-strong bg-wash/20 text-signal">
              <ShieldCheck size={18} weight="fill" />
            </span>
            <div className="min-w-0">
              <div className="font-display truncate text-sm font-bold tracking-wide text-heading">
                SUPER ADMIN CONSOLE
              </div>
              <div className="font-mono-num text-[11px] text-signal">
                超级裁判导播台 · #{serverState.roomId}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAdminDrawerOpen(false)}
            aria-label="收起裁判控制台"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-none border border-line bg-wash/5 text-body hover:bg-wash/12 hover:text-heading cursor-pointer"
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-4 border-b border-line bg-inset">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.Icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-1 border-b-2 py-2.5 text-[11px] font-bold transition cursor-pointer ${
                  active
                    ? 'border-line-strong bg-wash/12 text-signal'
                    : 'border-transparent text-body hover:bg-wash/5 hover:text-heading'
                }`}
              >
                <Icon size={15} weight={active ? 'fill' : 'bold'} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {activeTab === 'members' ? <AdminMembersTab state={serverState} userId={userId} /> : null}
          {activeTab === 'match' ? <AdminMatchTab state={serverState} /> : null}
          {activeTab === 'broadcast' ? <AdminBroadcastTab state={serverState} /> : null}
          {activeTab === 'rooms' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono-num text-xs font-bold text-body">
                  全部活跃房间 ({globalRooms.length})
                </span>
                <button
                  type="button"
                  disabled={loadingGlobalRooms}
                  onClick={() => void fetchGlobalRooms()}
                  className="inline-flex items-center gap-1 rounded-none border border-line bg-wash/5 px-2.5 py-1 text-[11px] font-semibold text-heading hover:bg-wash/10 cursor-pointer disabled:opacity-50"
                >
                  <ArrowsClockwise size={12} className={loadingGlobalRooms ? 'animate-spin' : ''} />
                  <span>刷新</span>
                </button>
              </div>

              {globalRooms.map((rm) => {
                const isCurr = rm.roomId === serverState.roomId;
                return (
                  <div
                    key={rm.roomId}
                    className={`rounded-none border p-3 space-y-2 ${
                      isCurr
                        ? 'border-line-strong bg-wash/10'
                        : 'border-line bg-inset'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono-num rounded bg-accent/20 px-1.5 py-0.5 text-[11px] font-bold text-heading">
                          #{rm.roomId}
                        </span>
                        <span className="truncate text-xs font-bold text-heading">{rm.title}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        {rm.roomLocked ? <Lock size={12} className="text-heading" /> : null}
                        {rm.frozen ? <Snowflake size={12} className="text-heading" /> : null}
                      </div>
                    </div>

                    <div className="font-mono-num text-[11px] text-body">
                      阶段 {rm.phase.toUpperCase()} · 参赛 {rm.playerCount}/10 · 在线 {rm.onlineCount} · 观战{' '}
                      {rm.spectatorCount}
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      {!isCurr ? (
                        <button
                          type="button"
                          onClick={() => void handleJumpRoom(rm.roomId)}
                          className="inline-flex items-center gap-1 rounded-none bg-signal px-2.5 py-1 text-[11px] font-bold text-ink hover:bg-signal cursor-pointer"
                        >
                          <SignIn size={12} weight="bold" />
                          <span>空降切换</span>
                        </button>
                      ) : (
                        <span className="font-mono-num text-[11px] font-bold text-signal">
                          当前房间
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          openModal({
                            kind: 'confirm',
                            title: `强制解散房间 #${rm.roomId}`,
                            message: `确定要强制解散房间 #${rm.roomId} 吗？房内全部成员将被强制断开。`,
                            confirmLabel: '确认解散',
                            danger: true,
                            onConfirm: async () => {
                              await closeGlobalRoom(rm.roomId);
                            }
                          })
                        }
                        className="end-delete inline-flex items-center gap-1 rounded-none border border-warning/40 bg-warning/12 px-2.5 py-1 text-[11px] font-semibold text-heading hover:bg-warning hover:text-ink cursor-pointer"
                      >
                        <Trash size={12} weight="bold" />
                        <span>解散</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-line bg-canvas px-4 py-3">
          <span className="font-mono-num text-[10px] text-body">
            房内裁判：{serverState.admins.length} 人
          </span>
          <button
            type="button"
            onClick={() =>
              openModal({
                kind: 'confirm',
                title: '退出管理员模式',
                message: '退出后将撤销当前会话的超级管理员权限，若当前未占参赛席位将转为普通观战席。',
                confirmLabel: '确认退出',
                onConfirm: async () => {
                  await logoutAdmin();
                }
              })
            }
            className="inline-flex items-center gap-1.5 rounded-none border border-line bg-wash/5 px-3 py-1.5 text-xs font-semibold text-body hover:border-warning/50 hover:bg-warning/15 hover:text-heading cursor-pointer"
          >
            <SignOut size={13} weight="bold" />
            <span>退出管理员模式</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
