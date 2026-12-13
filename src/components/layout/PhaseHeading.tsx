import type { PublicRoomState } from '../../types/match';

const PHASES = {
  lobby: ['01 / MATCH PREPARATION', '对局准备'],
  draft: ['02 / TEAM ASSEMBLY', '队长选人'],
  veto: ['03 / MAP PROTOCOL', '地图 BP'],
  duel: ['02 / SWISS ARENA', '瑞士轮赛场'],
  summary: ['04 / AFTER ACTION', '赛果总览']
} as const;

export function PhaseHeading({ state }: { state: PublicRoomState }) {
  const [code, title] = PHASES[state.phase];
  return (
    <div className="end-page-heading">
      <div>
        <div className="end-eyebrow">{code}</div>
        <h1>{title}<span className="end-deco" aria-hidden="true"> /</span></h1>
      </div>
      <div className="end-heading-meta">
        <div>ROOM / {state.roomId}</div>
        <div>{state.room.seriesFormat} · {state.players.length} PLAYERS</div>
      </div>
    </div>
  );
}
