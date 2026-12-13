import {
  ArrowCounterClockwise,
  ArrowRight,
  Lightning,
  Play,
  SlidersHorizontal,
  Snowflake
} from '@phosphor-icons/react';
import {
  DRAFT_SEQUENCE,
  getDraftTurnTeam,
  getSeriesFormat,
  getTeamName
} from '../../constants/game';
import { useMatchStore } from '../../store/useMatchStore';
import type { PublicRoomState } from '../../types/match';
import { DraftTimer } from './DraftTimer';

interface DraftHeaderProps {
  state: PublicRoomState;
  isHost: boolean;
  isAdmin?: boolean;
}

export function DraftHeader({ state, isHost, isAdmin = false }: DraftHeaderProps) {
  const sendAction = useMatchStore((s) => s.sendAction);
  const openModal = useMatchStore((s) => s.openModal);
  const setAdminDrawerOpen = useMatchStore((s) => s.setAdminDrawerOpen);
  const turnTeam = state.draft.completed
    ? null
    : getDraftTurnTeam(state, state.draft.stepIndex);

  return (
    <div className="esports-panel rounded-none p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-display rounded-none bg-accent px-2.5 py-1 text-xs font-bold tracking-wider text-ink">
            5EPL DRAFT
          </span>
          {state.draft.completed ? (
            <h2 className="font-display text-lg font-bold text-heading sm:text-xl">
              ROSTERS LOCKED // 5V5 阵容已锁定
            </h2>
          ) : (
            <h2 className="font-display text-lg font-bold text-heading sm:text-xl">
              PICK #{state.draft.stepIndex + 1} ·{' '}
              <span className={turnTeam === 'A' ? 'text-team-a' : 'text-heading'}>
                {turnTeam ? getTeamName(state, turnTeam) : ''}
              </span>{' '}
              选人回合
            </h2>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!state.draft.completed ? (
            <>
              <DraftTimer isHost={isHost} />
              {isHost ? (
                <button
                  type="button"
                  onClick={() => void sendAction('draft:autoComplete')}
                  className="inline-flex items-center gap-1.5 rounded-none border border-line bg-wash/5 px-3 py-2 text-xs font-semibold text-heading transition hover:border-line hover:bg-wash/10  cursor-pointer"
                >
                  <Lightning size={14} weight="bold" className="text-heading" />
                  <span>自动选人</span>
                </button>
              ) : null}
            </>
          ) : isHost ? (
            <button
              type="button"
              onClick={() => void sendAction('veto:start')}
              className="font-display inline-flex items-center gap-1.5 rounded-none bg-accent px-4 py-2 text-xs font-bold tracking-wider text-ink shadow-none transition hover:bg-accent  cursor-pointer"
            >
              <span>进入 {getSeriesFormat(state)} 地图 BP</span>
              <ArrowRight size={14} weight="bold" />
            </button>
          ) : null}

          {isHost ? (
            <button
              type="button"
              disabled={!state.draft.history.length}
              onClick={() => void sendAction('draft:undo')}
              className="inline-flex items-center gap-1.5 rounded-none border border-line bg-wash/5 px-3 py-2 text-xs font-semibold text-heading transition hover:border-line hover:bg-wash/10  disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ArrowCounterClockwise size={14} weight="bold" />
              <span>撤销</span>
            </button>
          ) : null}

          {isAdmin ? (
            <>
              <button
                type="button"
                onClick={() =>
                  void sendAction('admin:toggleFreeze', { frozen: !state.adminControl.frozen })
                }
                className={`inline-flex items-center gap-1.5 rounded-none border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                  state.adminControl.frozen
                    ? 'border-line-strong bg-wash/20 text-positive hover:bg-wash/30'
                    : 'border-warning/45 bg-warning/12 text-heading hover:bg-warning/25'
                }`}
              >
                {state.adminControl.frozen ? (
                  <>
                    <Play size={14} weight="fill" />
                    <span>解冻</span>
                  </>
                ) : (
                  <>
                    <Snowflake size={14} weight="fill" />
                    <span>冻结</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  openModal({
                    kind: 'confirm',
                    title: '仅重开 5EPL 选人',
                    message: '保留当前 10 人名单与双队长，清空选人结果并重开蛇形选人？',
                    confirmLabel: '确认重开',
                    danger: true,
                    onConfirm: async () => {
                      await sendAction('admin:resetDraftOnly');
                    }
                  })
                }
                className="inline-flex items-center gap-1 rounded-none border border-line-strong bg-wash/14 px-2.5 py-2 text-xs font-semibold text-signal hover:bg-wash/25 cursor-pointer"
              >
                <span>仅重选人</span>
              </button>
              <button
                type="button"
                onClick={() => setAdminDrawerOpen(true)}
                className="inline-flex items-center gap-1 rounded-none border border-line-strong bg-wash/20 px-2.5 py-2 text-xs font-bold text-signal hover:bg-wash/35 cursor-pointer"
              >
                <SlidersHorizontal size={14} weight="bold" />
                <span>干涉台</span>
              </button>
            </>
          ) : null}
        </div>
      </div>

      {/* 1-2-2-2-1 Snake Sequence Track */}
      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
        {DRAFT_SEQUENCE.map((_, idx) => {
          const team = getDraftTurnTeam(state, idx);
          const done = idx < state.draft.stepIndex;
          const curr = idx === state.draft.stepIndex && !state.draft.completed;

          const cellCls = curr
            ? team === 'A'
              ? 'border-line-strong bg-wash/20 text-team-a shadow-none'
              : 'border-warning bg-warning/20 text-heading shadow-none'
            : done
            ? 'border-line bg-wash/[0.03] text-muted line-through'
            : team === 'A'
            ? 'border-line-strong bg-wash/[0.04] text-team-a/75'
            : 'border-warning/20 bg-warning/[0.04] text-heading/75';

          return (
            <div
              key={idx}
              className={`font-mono-num rounded-none border px-2 py-1.5 text-center text-[11px] font-bold transition ${cellCls}`}
            >
              #{idx + 1} {team === 'A' ? 'TEAM A' : 'TEAM B'}
            </div>
          );
        })}
      </div>
    </div>
  );
}
