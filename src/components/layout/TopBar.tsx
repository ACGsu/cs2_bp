import {
  Check,
  ClipboardText,
  Crosshair,
  GlobeHemisphereWest,
  Key,
  SignOut,
  SlidersHorizontal,
  SpeakerHigh,
  SpeakerSlash,
  WifiSlash
} from '@phosphor-icons/react';
import { canManageRoom, getSeriesFormat, isDuelFormat } from '../../constants/game';
import { useMatchStore } from '../../store/useMatchStore';
import type { NavPhase, UserRole } from '../../types/match';
import { Avatar } from '../common/Avatar';
import { StatusDot } from '../common/StatusDot';
import { ThemeToggle } from './ThemeToggle';

const NAV_TABS: Array<{ id: NavPhase; code: string; label: string }> = [
  { id: 'login', code: '01', label: '进入房间' },
  { id: 'lobby', code: '02', label: '房间大厅' },
  { id: 'draft', code: '03', label: '5EPL 选人' },
  { id: 'veto', code: '04', label: 'BO5 BP' },
  { id: 'summary', code: '05', label: '对阵总览' }
];

const ROLE_META: Record<UserRole, { label: string; badgeClass: string }> = {
  admin: {
    label: 'ADMIN / 裁判',
    badgeClass: 'admin-badge-glow border-line-strong bg-wash/20 text-signal'
  },
  host: {
    label: '房主 / 裁判',
    badgeClass: 'border-accent/45 bg-accent/14 text-heading'
  },
  captainA: {
    label: '队长 A',
    badgeClass: 'border-line-strong bg-wash/12 text-team-a'
  },
  captainB: {
    label: '队长 B',
    badgeClass: 'border-warning/45 bg-warning/12 text-heading'
  },
  player: {
    label: '房间队员',
    badgeClass: 'border-line bg-wash/6 text-heading'
  },
  spectator: {
    label: '观战席',
    badgeClass: 'border-line bg-wash/4 text-body'
  }
};

export function TopBar() {
  const serverState = useMatchStore((s) => s.serverState);
  const userId = useMatchStore((s) => s.userId);
  const role = useMatchStore((s) => s.role);
  const isAdmin = useMatchStore((s) => s.isAdmin);
  const adminEnabled = useMatchStore((s) => s.adminEnabled);
  const adminDrawerOpen = useMatchStore((s) => s.adminDrawerOpen);
  const connected = useMatchStore((s) => s.connected);
  const reconnecting = useMatchStore((s) => s.reconnecting);
  const soundMuted = useMatchStore((s) => s.soundMuted);
  const toggleSoundMuted = useMatchStore((s) => s.toggleSoundMuted);
  const sendAction = useMatchStore((s) => s.sendAction);
  const exitRoom = useMatchStore((s) => s.exitRoom);
  const openModal = useMatchStore((s) => s.openModal);
  const setAdminDrawerOpen = useMatchStore((s) => s.setAdminDrawerOpen);

  const currentPhase: NavPhase = serverState ? serverState.phase : 'login';
  const isHost = canManageRoom(serverState, userId, isAdmin);
  const seriesFormat = getSeriesFormat(serverState);
  const isDuelMode = isDuelFormat(serverState);
  const rm = role ? ROLE_META[role] : ROLE_META.spectator;

  const navTabs: Array<{ id: NavPhase; code: string; label: string }> = isDuelMode
    ? [
        { id: 'login', code: '01', label: '进入房间' },
        { id: 'lobby', code: '02', label: '单挑大厅' },
        { id: 'duel', code: '03', label: '瑞士轮赛场' },
        { id: 'summary', code: '04', label: '赛果总览' }
      ]
    : NAV_TABS;

  const myPlayer = serverState?.players.find((p) => p.ownerUserId === userId) || null;
  const myAdmin = serverState?.admins?.find((a) => a.userId === userId) || null;
  const mySpectator = serverState?.spectators.find((s) => s.userId === userId) || null;
  const displayName = myPlayer?.name || myAdmin?.name || mySpectator?.name || 'SPECTATOR';
  const displayColor = myPlayer?.color || myAdmin?.color || mySpectator?.color;
  const displayAvatar = myPlayer?.avatarUrl || myAdmin?.avatarUrl || mySpectator?.avatarUrl;

  return (
    <header className="end-command-bar sticky top-0 z-40 border-b border-line">
      <div className="end-header-inner mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-3 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="end-brand-mark flex h-9 w-9 items-center justify-center text-heading">
            <Crosshair size={20} weight="bold" />
          </div>
          <div className="hidden sm:block leading-tight">
            <div className="font-display text-sm font-bold tracking-wider text-heading">
              CS2 INHOUSE
            </div>
            <div className="font-mono-num text-[10px] tracking-widest text-body">
              5EPL · BO3/BO5 · 1V1 SOLO
            </div>
          </div>
        </div>

        {/* Phase Stepper */}
        <nav
          className="end-phase-nav no-scrollbar flex overflow-x-auto"
          aria-label="赛事阶段导航"
        >
          {navTabs.map((tab) => {
            const tabLabel =
              tab.id === 'veto'
                ? serverState
                  ? `${seriesFormat} BP`
                  : '地图 BP'
                : tab.label;
            const active = tab.id === currentPhase;
            const done =
              (tab.id === 'login' && Boolean(serverState)) ||
              (tab.id === 'draft' && Boolean(serverState?.draft.completed)) ||
              (tab.id === 'veto' && Boolean(serverState?.veto.completed)) ||
              (tab.id === 'duel' && Boolean(serverState?.duel?.completed));
            const clickable = Boolean(serverState && tab.id !== 'login' && isHost);

            return (
              <button
                key={tab.id}
                type="button"
                aria-current={active ? 'step' : undefined}
                disabled={!clickable && !active}
                title={
                  !serverState
                    ? '请先进入房间'
                    : isHost
                    ? `切换到${tabLabel}`
                    : '由房主控制阶段推进'
                }
                onClick={() => {
                  if (clickable) {
                    void sendAction('phase:set', { phase: tab.id });
                  }
                }}
                className={`relative inline-flex items-center gap-1.5 whitespace-nowrap px-2 sm:px-3.5 text-xs font-semibold transition border-b-2 ${
                  active
                    ? 'border-accent bg-accent/8 text-heading'
                    : done
                    ? 'border-transparent text-body hover:bg-wash/5 hover:text-heading'
                    : 'border-transparent text-muted'
                } ${clickable ? 'cursor-pointer' : 'disabled:opacity-60 disabled:cursor-default'}`}
              >
                <span
                  className={`font-mono-num text-[10px] ${
                    active
                      ? 'text-heading'
                      : done
                      ? 'text-positive'
                      : 'text-muted'
                  }`}
                >
                  {done && !active ? <Check size={12} weight="bold" /> : tab.code}
                </span>
                <span className={active ? 'inline' : 'hidden sm:inline'}>{tabLabel}</span>
              </button>
            );
          })}
        </nav>

        {/* User / Status Area */}
        <div className="flex items-center gap-2 shrink-0">
          <ThemeToggle />
          <button
            type="button"
            onClick={toggleSoundMuted}
            title={soundMuted ? '已静音（点击开启提示音效）' : '提示音效已开启（点击静音）'}
            aria-label={soundMuted ? '开启提示音效' : '静音提示音效'}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-none border transition cursor-pointer ${
              soundMuted
                ? 'border-line bg-wash/4 text-muted hover:border-line hover:text-body'
                : 'border-accent/35 bg-accent/12 text-heading hover:bg-accent/22'
            }`}
          >
            {soundMuted ? <SpeakerSlash size={15} weight="bold" /> : <SpeakerHigh size={15} weight="bold" />}
          </button>

          {!serverState ? (
            isAdmin ? (
              <button
                type="button"
                onClick={() => openModal({ kind: 'globalRooms' })}
                className="inline-flex items-center gap-1.5 rounded-none border border-line-strong bg-wash/18 px-2.5 py-1.5 text-[11px] font-bold text-signal transition hover:bg-wash/30 cursor-pointer"
              >
                <GlobeHemisphereWest size={14} weight="bold" />
                <span>全局控制台</span>
              </button>
            ) : (
              <span className="font-mono-num rounded-none border border-line bg-wash/4 px-2.5 py-1 text-[11px] font-medium text-body">
                STANDBY
              </span>
            )
          ) : (
            <>
              <div
                className="hidden md:inline-flex items-center gap-1.5 rounded-none border border-line bg-surface px-2.5 py-1.5 text-[11px] font-medium text-heading"
                title="当前房间实时联机状态"
              >
                <StatusDot
                  status={connected ? 'online' : reconnecting ? 'reconnecting' : 'offline'}
                />
                <span className="font-mono-num">
                  {connected ? `LIVE · ${serverState.onlineCount || 1}` : '重连中'}
                </span>
              </div>

              <span
                className={`font-display rounded-none border px-2.5 py-1 text-[11px] font-bold tracking-wide ${rm.badgeClass}`}
              >
                {rm.label}
              </span>

              {serverState.auditLog.length > 0 ? (
                <button
                  type="button"
                  onClick={() => openModal({ kind: 'auditLog' })}
                  title="查看本房裁判审计日志"
                  aria-label="查看裁判审计日志"
                  className="inline-flex items-center gap-1 rounded-none border border-line bg-wash/5 px-2 py-1.5 text-[11px] font-medium text-body transition hover:border-line hover:text-heading cursor-pointer"
                >
                  <ClipboardText size={14} weight="bold" />
                  <span className="font-mono-num hidden lg:inline">
                    {serverState.auditLog.length}
                  </span>
                </button>
              ) : null}

              {isAdmin ? (
                <button
                  type="button"
                  onClick={() => setAdminDrawerOpen(!adminDrawerOpen)}
                  className="admin-badge-glow inline-flex items-center gap-1.5 rounded-none border border-line-strong bg-wash/25 px-2.5 py-1.5 text-xs font-bold text-signal transition hover:bg-wash/45  cursor-pointer"
                >
                  <SlidersHorizontal size={14} weight="bold" />
                  <span>裁判台</span>
                </button>
              ) : adminEnabled ? (
                <button
                  type="button"
                  onClick={() => openModal({ kind: 'adminAuth' })}
                  title="管理员密钥提权"
                  aria-label="管理员密钥提权"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-none border border-line bg-wash/5 text-body transition hover:border-line-strong hover:bg-wash/15 hover:text-signal cursor-pointer"
                >
                  <Key size={14} weight="bold" />
                </button>
              ) : null}

              <div className="hidden sm:flex items-center gap-2 rounded-none border border-line bg-surface py-1 pl-1.5 pr-2.5">
                <Avatar
                  name={displayName}
                  color={displayColor}
                  avatarUrl={displayAvatar}
                  size="sm"
                />
                <div className="leading-tight">
                  <div className="max-w-[100px] truncate text-xs font-semibold text-heading">
                    {displayName}
                  </div>
                  <div className="font-mono-num text-[10px] text-body">
                    #{serverState.roomId}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void exitRoom()}
                title="退出当前房间"
                className="inline-flex items-center gap-1 rounded-none border border-warning/35 bg-warning/10 px-2.5 py-1.5 text-xs font-semibold text-heading transition hover:border-warning/60 hover:bg-warning/20 hover:text-heading  cursor-pointer"
              >
                <SignOut size={14} weight="bold" />
                <span className="hidden sm:inline">退出</span>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="end-system-strip">
        <div>
          <span><i className="end-strip-marker" aria-hidden="true" />PRIVATE MATCH OPERATIONS</span>
          <span className="end-strip-secondary">5V5 / 1V1 · REALTIME ROOM SYNC</span>
          <span>{serverState ? `ROOM / ${serverState.roomId}` : 'AWAITING ROOM ENTRY'}</span>
        </div>
      </div>

      {serverState && reconnecting ? (
        <div className="border-t border-warning/25 bg-warning/10 px-4 py-1.5 text-center text-xs font-medium text-heading">
          <span className="inline-flex items-center gap-1.5">
            <WifiSlash size={14} weight="bold" />
            正在尝试重新连接房间服务器，重连成功后将自动同步最新赛事状态...
          </span>
        </div>
      ) : null}
    </header>
  );
}
