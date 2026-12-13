import {
  getDeciderMapNum,
  getMapVetoStatus,
  getTeamName,
  getVetoSteps,
  resolvePickSides
} from '../../constants/game';
import { getMapMeta } from '../../constants/maps';
import { useMatchStore } from '../../store/useMatchStore';
import type { DeciderSideMode, PublicRoomState, TeamKey } from '../../types/match';

interface MapPillarCardProps {
  state: PublicRoomState;
  mapId: string;
  activeTeam: TeamKey | null;
  canActCurr: boolean;
  isHost: boolean;
}

export function MapPillarCard({
  state,
  mapId,
  activeTeam,
  canActCurr,
  isHost
}: MapPillarCardProps) {
  const sendAction = useMatchStore((s) => s.sendAction);

  const meta = getMapMeta(mapId);
  const mapName = meta?.name || mapId.toUpperCase();
  const mapCn = meta?.cn || '';
  const accentClass = meta?.accentClass || 'map-accent-de_mirage';
  const currStep = getVetoSteps(state)[state.veto.stepIndex] || null;
  const deciderMapNum = getDeciderMapNum(state);
  const pending = state.veto.awaitingSide;

  const vetoStatus = getMapVetoStatus(state, mapId);
  const clickable = Boolean(
    vetoStatus.status === 'AVAILABLE' &&
      !pending &&
      !state.veto.completed &&
      activeTeam &&
      canActCurr
  );

  let cardBorder = 'border-line';
  if (vetoStatus.status === 'BANNED') {
    cardBorder = 'border-warning/40 opacity-65';
  } else if (vetoStatus.status === 'PICKED') {
    cardBorder = 'border-line-strong shadow-none';
  } else if (vetoStatus.status === 'AWAITING_SIDE') {
    cardBorder = 'border-accent shadow-none';
  } else if (vetoStatus.status === 'DECIDER') {
    cardBorder = 'border-accent/90 shadow-none';
  } else if (clickable) {
    cardBorder =
      'border-line hover:border-accent  shadow-none cursor-pointer';
  }

  const deciderModes: Array<{ mode: DeciderSideMode; label: string; activeCls: string }> = [
    { mode: 'KNIFE', label: '拼刀', activeCls: 'bg-accent text-ink border-accent' },
    { mode: 'A_CT', label: 'A CT', activeCls: 'bg-team-a text-ink border-line-strong' },
    { mode: 'A_T', label: 'B CT', activeCls: 'bg-warning text-ink border-warning' }
  ];

  const innerContent = (
    <>
      {meta ? (
        <img
          src={meta.image}
          alt={mapName}
          className={`absolute inset-0 h-full w-full object-cover transition duration-100 ${
            vetoStatus.status === 'BANNED'
              ? 'grayscale scale-100'
              : clickable
              ? ''
              : ''
          }`}
        />
      ) : null}

      {/* Top/Bottom Dark Scrim for High Contrast */}
      <div className="pointer-events-none absolute inset-0 map-scrim" />

      {vetoStatus.status === 'BANNED' ? (
        <div className="ban-diagonal-hatch pointer-events-none absolute inset-0 z-10" />
      ) : null}

      {/* Top Row */}
      <div className="relative z-20 flex items-center justify-between gap-2">
        {vetoStatus.status === 'BANNED' ? (
          <span className="font-display rounded bg-warning px-2 py-0.5 text-[10px] font-bold text-ink">
            BANNED
          </span>
        ) : vetoStatus.status === 'PICKED' ? (
          <span className="font-display rounded bg-positive px-2 py-0.5 text-[10px] font-bold text-ink">
            MAP {vetoStatus.data.mapNum}
          </span>
        ) : vetoStatus.status === 'AWAITING_SIDE' ? (
          <span className="font-display rounded bg-accent px-2 py-0.5 text-[10px] font-bold text-ink">
            MAP {vetoStatus.data.mapNum}
          </span>
        ) : vetoStatus.status === 'DECIDER' ? (
          <span className="font-display rounded bg-accent px-2 py-0.5 text-[10px] font-bold text-ink">
            MAP {deciderMapNum} · DECIDER
          </span>
        ) : (
          <span className="font-mono-num text-[10px] font-medium text-body">{mapId}</span>
        )}
        <span className={`h-2 w-2 shrink-0 rounded-full ${accentClass}`} />
      </div>

      {/* Center Map Title */}
      <div className="relative z-20 my-auto py-4">
        <div className="font-display text-xl font-bold tracking-wide text-photo shadow-none">
          {mapName}
        </div>
        <div className="mt-1 text-xs font-medium text-photo-body">{mapCn}</div>
      </div>

      {/* Bottom Status / Controls */}
      <div className="relative z-20 border-t border-line pt-2.5">
        {vetoStatus.status === 'BANNED' ? (
          <div className="space-y-0.5">
            <div className="font-mono-num text-[10px] font-bold text-heading">REMOVED BY</div>
            <div className="font-display truncate text-xs font-bold text-heading">
              {getTeamName(state, vetoStatus.data.by)}
            </div>
          </div>
        ) : vetoStatus.status === 'PICKED' ? (
          (() => {
            const { ctTeamName, tTeamName } = resolvePickSides(vetoStatus.data, state);
            return (
              <div className="font-mono-num space-y-0.5 text-[11px]">
                <div className="truncate font-bold text-positive">
                  PICK: {getTeamName(state, vetoStatus.data.pickedBy)}
                </div>
                <div className="truncate text-team-a">CT: {ctTeamName}</div>
                <div className="truncate text-heading">T: {tTeamName}</div>
              </div>
            );
          })()
        ) : vetoStatus.status === 'AWAITING_SIDE' ? (
          <div className="font-mono-num text-[11px] font-bold text-heading animate-pulse">
            SELECTING SIDE...
          </div>
        ) : vetoStatus.status === 'DECIDER' ? (
          <div className="grid grid-cols-3 gap-1">
            {deciderModes.map((item) => {
              const active = vetoStatus.data.sideMode === item.mode;
              return (
                <button
                  key={item.mode}
                  type="button"
                  disabled={!isHost}
                  onClick={() => void sendAction('veto:deciderSide', { mode: item.mode })}
                  className={`font-mono-num rounded border px-1 py-1 text-[10px] font-bold transition ${
                    active
                      ? item.activeCls
                      : 'border-line bg-black/60 text-body hover:bg-black/80'
                  } ${isHost ? 'cursor-pointer' : 'disabled:opacity-80 cursor-default'}`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-num text-[10px] font-semibold text-body">OPEN</span>
            {clickable && currStep ? (
              <span
                className={`font-display rounded border px-2 py-0.5 text-[10px] font-bold ${
                  currStep.type === 'BAN'
                    ? 'border-warning/60 bg-warning/20 text-heading'
                    : 'border-line-strong bg-wash/20 text-positive'
                }`}
              >
                {currStep.type}
              </span>
            ) : null}
          </div>
        )}
      </div>
    </>
  );

  if (clickable) {
    return (
      <button
        type="button"
        onClick={() => void sendAction('veto:map', { mapId })}
        className={`map-pillar group map-pillar relative flex min-h-[260px] lg:min-h-[340px] flex-col justify-between overflow-hidden rounded-none border-2 bg-surface p-3.5 text-left transition duration-100  ${cardBorder}`}
      >
        {innerContent}
      </button>
    );
  }

  return (
    <div
      className={`map-pillar relative flex min-h-[260px] lg:min-h-[340px] flex-col justify-between overflow-hidden rounded-none border-2 bg-surface p-3.5 text-left transition duration-100 ${cardBorder}`}
    >
      {innerContent}
    </div>
  );
}
