import { Shield, Sword } from '@phosphor-icons/react';
import { canActAsTeam, getTeamName } from '../../constants/game';
import { getMapMeta } from '../../constants/maps';
import { useMatchStore } from '../../store/useMatchStore';
import type { PublicRoomState } from '../../types/match';

interface SidePickBannerProps {
  state: PublicRoomState;
  userId: string | null;
}

export function SidePickBanner({ state, userId }: SidePickBannerProps) {
  const isAdmin = useMatchStore((s) => s.isAdmin);
  const sendAction = useMatchStore((s) => s.sendAction);
  const pending = state.veto.awaitingSide;

  if (!pending) return null;

  const mapMeta = getMapMeta(pending.mapId);
  const canSide = canActAsTeam(state, userId, pending.sidePicker, isAdmin);

  return (
    <div className="esports-panel-elevated rounded-none border-accent/50 bg-surface    p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          {mapMeta ? (
            <img
              src={mapMeta.image}
              alt={mapMeta.name}
              className="h-14 w-11 shrink-0 rounded-none border border-line object-cover"
            />
          ) : null}
          <div>
            <div className="font-mono-num text-xs font-bold text-heading">
              MAP {pending.mapNum} · {mapMeta ? `${mapMeta.name} (${mapMeta.cn})` : pending.mapId}
            </div>
            <div className="font-display mt-0.5 text-lg font-bold text-heading sm:text-xl">
              <span className={pending.sidePicker === 'A' ? 'text-team-a' : 'text-heading'}>
                {getTeamName(state, pending.sidePicker)}
              </span>{' '}
              选择开局阵营
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={!canSide}
            onClick={() => void sendAction('veto:side', { side: 'CT' })}
            className="font-display inline-flex items-center gap-2 rounded-none bg-team-a px-4 py-2.5 text-xs font-bold text-ink shadow-none transition hover:bg-team-a  disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <Shield size={15} weight="fill" />
            <span>START CT (反恐精英)</span>
          </button>
          <button
            type="button"
            disabled={!canSide}
            onClick={() => void sendAction('veto:side', { side: 'T' })}
            className="font-display inline-flex items-center gap-2 rounded-none bg-warning px-4 py-2.5 text-xs font-bold text-ink shadow-none transition hover:bg-warning  disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <Sword size={15} weight="fill" />
            <span>START T (恐怖分子)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
