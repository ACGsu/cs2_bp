import { useEffect, useState } from 'react';
import {
  ArrowsLeftRight,
  BellRinging,
  Coins,
  Copy,
  Crosshair,
  MapTrifold,
  Play,
  ShareNetwork,
  Star,
  UploadSimple,
  UserPlus,
  Users
} from '@phosphor-icons/react';
import {
  DUEL_PRESET_RULES,
  DUEL_START_RATING,
  getMaxPlayers,
  getPlayer,
  getRecommendedSwissRounds,
  getSeriesFormat,
  isDuelFormat,
  isMatchStarted
} from '../../constants/game';
import { copyToClipboard } from '../../services/export';
import { useMatchStore } from '../../store/useMatchStore';
import type { PublicRoomState, SeriesFormat } from '../../types/match';

interface MatchupBannerProps {
  state: PublicRoomState;
  isHost: boolean;
}

export function MatchupBanner({ state, isHost }: MatchupBannerProps) {
  const enteredPasswordCache = useMatchStore((s) => s.enteredPasswordCache);
  const sendAction = useMatchStore((s) => s.sendAction);
  const pushToast = useMatchStore((s) => s.pushToast);
  const openModal = useMatchStore((s) => s.openModal);

  const [titleDraft, setTitleDraft] = useState(state.room.title);
  const [titleFocused, setTitleFocused] = useState(false);

  const [teamADraft, setTeamADraft] = useState(state.room.teamAName);
  const [teamAFocused, setTeamAFocused] = useState(false);

  const [teamBDraft, setTeamBDraft] = useState(state.room.teamBName);
  const [teamBFocused, setTeamBFocused] = useState(false);

  const [coinAnimating, setCoinAnimating] = useState(false);

  useEffect(() => {
    if (!titleFocused) setTitleDraft(state.room.title);
  }, [state.room.title, titleFocused]);

  useEffect(() => {
    if (!teamAFocused) setTeamADraft(state.room.teamAName);
  }, [state.room.teamAName, teamAFocused]);

  useEffect(() => {
    if (!teamBFocused) setTeamBDraft(state.room.teamBName);
  }, [state.room.teamBName, teamBFocused]);

  const capA = getPlayer(state, state.captains.A);
  const capB = getPlayer(state, state.captains.B);
  const seriesFormat = getSeriesFormat(state);
  const isDuelMode = isDuelFormat(state);
  const maxPlayers = getMaxPlayers(state);
  const matchStarted = isMatchStarted(state);
  const duel = state.duel;

  const [duelRuleDraft, setDuelRuleDraft] = useState(duel.config.ruleNote);
  const [duelRuleFocused, setDuelRuleFocused] = useState(false);

  useEffect(() => {
    if (!duelRuleFocused) setDuelRuleDraft(duel.config.ruleNote);
  }, [duel.config.ruleNote, duelRuleFocused]);

  const ready = isDuelMode
    ? state.players.length >= 2 && state.players.length <= maxPlayers
    : Boolean(state.players.length === 10 && capA && capB && capA.id !== capB.id);
  const boundPlayers = state.players.filter((p) => Boolean(p.ownerUserId));
  const readyCount = boundPlayers.filter((p) => p.ready).length;
  const unreadyCount = boundPlayers.length - readyCount;
  const inviteUrl = `${window.location.origin}/?room=${encodeURIComponent(state.roomId)}`;

  const handleCopyInviteLink = async () => {
    const ok = await copyToClipboard(inviteUrl);
    pushToast(
      ok ? '已复制房间直达链接（不含密码）' : '复制失败，请手动复制',
      ok ? 'success' : 'error'
    );
  };

  const handleCopyGroupInvite = async () => {
    const text = `CS2 内战房间已开启 [${seriesFormat}]\n点击加入：${inviteUrl}\n房间号：${state.roomId}\n密码：${enteredPasswordCache}`;
    const ok = await copyToClipboard(text);
    pushToast(
      ok ? '已复制群邀请文案（含链接与密码）' : '复制失败，请手动复制',
      ok ? 'success' : 'error'
    );
  };

  const handleStartDraft = () => {
    if (!isHost || !ready) return;
    if (isDuelMode) {
      if (duel.started) {
        void sendAction('phase:set', { phase: 'duel' });
        return;
      }
      if (unreadyCount > 0) {
        openModal({
          kind: 'confirm',
          title: '仍有选手尚未点击准备',
          message: `当前有 ${unreadyCount} 名已入座真人选手尚未准备就绪（已准备 ${readyCount}/${boundPlayers.length}），确定仍要立即开启 1v1 单挑排位赛吗？`,
          confirmLabel: '仍要开赛',
          onConfirm: async () => {
            await sendAction('duel:start');
          }
        });
        return;
      }
      void sendAction('duel:start');
      return;
    }

    if (unreadyCount > 0) {
      openModal({
        kind: 'confirm',
        title: '仍有选手尚未点击准备',
        message: `当前有 ${unreadyCount} 名已入座真人选手尚未准备就绪（已准备 ${readyCount}/${boundPlayers.length}），确定仍要立即开启 5EPL 队长选人吗？`,
        confirmLabel: '仍要开选',
        onConfirm: async () => {
          await sendAction('draft:start');
        }
      });
      return;
    }
    void sendAction('draft:start');
  };

  const handleDuelRuleCommit = () => {
    setDuelRuleFocused(false);
    const trimmed = duelRuleDraft.trim();
    if (isHost && !duel.started && trimmed && trimmed !== duel.config.ruleNote) {
      void sendAction('duel:updateConfig', { ruleNote: trimmed });
    } else {
      setDuelRuleDraft(duel.config.ruleNote);
    }
  };

  const handleTitleCommit = () => {
    setTitleFocused(false);
    const trimmed = titleDraft.trim();
    if (isHost && trimmed && trimmed !== state.room.title) {
      void sendAction('room:updateMeta', { title: trimmed });
    } else {
      setTitleDraft(state.room.title);
    }
  };

  const handleTeamCommit = (side: 'A' | 'B') => {
    if (side === 'A') {
      setTeamAFocused(false);
      const trimmed = teamADraft.trim();
      if (isHost && trimmed && trimmed !== state.room.teamAName) {
        void sendAction('room:updateMeta', { teamAName: trimmed });
      } else {
        setTeamADraft(state.room.teamAName);
      }
    } else {
      setTeamBFocused(false);
      const trimmed = teamBDraft.trim();
      if (isHost && trimmed && trimmed !== state.room.teamBName) {
        void sendAction('room:updateMeta', { teamBName: trimmed });
      } else {
        setTeamBDraft(state.room.teamBName);
      }
    }
  };

  const handleCoinFlip = () => {
    if (!isHost || state.draft.started) return;
    setCoinAnimating(true);
    window.setTimeout(() => setCoinAnimating(false), 750);
    void sendAction('coin:flip');
  };

  return (
    <div className="esports-panel rounded-none overflow-hidden">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3 sm:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="font-mono-num shrink-0 rounded-none border border-accent/40 bg-accent/14 px-2 py-1 text-xs font-bold text-heading">
            #{state.roomId}
          </span>
          <input
            type="text"
            maxLength={60}
            value={titleDraft}
            readOnly={!isHost}
            disabled={!isHost}
            aria-label="赛事房间标题"
            onFocus={() => setTitleFocused(true)}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={handleTitleCommit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
            className="font-display min-w-[180px] flex-1 truncate rounded-none border border-transparent bg-transparent px-2 py-1 text-sm font-bold text-heading outline-none transition enabled:hover:border-line enabled:focus:border-accent enabled:focus:bg-inset"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* BO3 / BO5 / 1V1 Format Switcher */}
          <div
            className="inline-flex items-center rounded-none border border-line bg-inset p-0.5"
            role="group"
            aria-label="赛事赛制选择"
          >
            {(['BO3', 'BO5', '1V1'] as const satisfies readonly SeriesFormat[]).map((fmt) => {
              const active = seriesFormat === fmt;
              const canSwitch = isHost && !state.veto.started && !matchStarted;
              return (
                <button
                  key={fmt}
                  type="button"
                  disabled={!canSwitch}
                  title={
                    canSwitch
                      ? `切换赛制为 ${fmt === '1V1' ? '1V1 单挑排位' : fmt}`
                      : matchStarted || state.veto.started
                      ? '比赛已开始，请先重置后再切换赛制'
                      : `当前赛制：${seriesFormat}`
                  }
                  onClick={() => {
                    if (canSwitch && !active) {
                      void sendAction('room:updateMeta', { seriesFormat: fmt });
                    }
                  }}
                  className={`font-mono-num rounded-none px-2.5 py-1 text-[11px] font-bold transition ${
                    active
                      ? 'bg-accent text-ink shadow-none'
                      : 'text-body hover:text-heading'
                  } ${canSwitch ? 'cursor-pointer' : 'cursor-default opacity-85'}`}
                >
                  {fmt === '1V1' ? '1V1 单挑' : fmt}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => void handleCopyInviteLink()}
            className="inline-flex items-center gap-1.5 rounded-none border border-line bg-wash/5 px-2.5 py-1.5 text-xs font-semibold text-heading transition hover:border-line hover:bg-wash/10  cursor-pointer"
          >
            <Copy size={13} weight="bold" />
            <span>复制邀请链接</span>
          </button>

          {enteredPasswordCache ? (
            <button
              type="button"
              onClick={() => void handleCopyGroupInvite()}
              className="inline-flex items-center gap-1.5 rounded-none border border-line bg-wash/5 px-2.5 py-1.5 text-xs font-semibold text-heading transition hover:border-line hover:bg-wash/10  cursor-pointer"
            >
              <ShareNetwork size={13} weight="bold" />
              <span>复制群邀请</span>
            </button>
          ) : null}

          {isHost ? (
            <>
              <button
                type="button"
                disabled={matchStarted}
                onClick={() => void sendAction('lobby:readyCheck')}
                title="向所有已入座未准备队员发送准备提醒"
                className="inline-flex items-center gap-1.5 rounded-none border border-line-strong bg-wash/12 px-2.5 py-1.5 text-xs font-semibold text-positive transition hover:bg-wash/22  disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                <BellRinging size={13} weight="bold" />
                <span>全员点名 ({readyCount}/{boundPlayers.length})</span>
              </button>

              {!isDuelMode ? (
                <button
                  type="button"
                  onClick={() => openModal({ kind: 'mapPool' })}
                  className="font-mono-num inline-flex items-center gap-1.5 rounded-none border border-line bg-wash/5 px-2.5 py-1.5 text-xs font-semibold text-heading transition hover:border-line hover:bg-wash/10  cursor-pointer"
                >
                  <MapTrifold size={13} weight="bold" />
                  <span>地图池 ({state.activeMapIds.length}/7)</span>
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => openModal({ kind: 'bulkImport' })}
                className="inline-flex items-center gap-1.5 rounded-none border border-line bg-wash/5 px-2.5 py-1.5 text-xs font-semibold text-heading transition hover:border-line hover:bg-wash/10  cursor-pointer"
              >
                <UploadSimple size={13} weight="bold" />
                <span>批量导入</span>
              </button>

              {state.players.length < maxPlayers ? (
                <button
                  type="button"
                  onClick={() => void sendAction('player:fillDemo')}
                  className="inline-flex items-center gap-1.5 rounded-none border border-line bg-wash/5 px-2.5 py-1.5 text-xs font-semibold text-heading transition hover:border-line hover:bg-wash/10  cursor-pointer"
                >
                  <Users size={13} weight="bold" />
                  <span>
                    {isDuelMode
                      ? state.players.length < 8
                        ? '补至 8 人'
                        : '补满 16 人'
                      : '补满 10 人'}
                  </span>
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => openModal({ kind: 'player', player: null })}
                className="inline-flex items-center gap-1.5 rounded-none border border-accent/50 bg-accent/15 px-3 py-1.5 text-xs font-bold text-heading transition hover:bg-accent hover:text-ink  cursor-pointer"
              >
                <UserPlus size={13} weight="bold" />
                <span>添加玩家</span>
              </button>
            </>
          ) : null}
        </div>
      </div>

      {/* Mode Specific Main Grid */}
      {isDuelMode ? (
        <div className="grid grid-cols-1 divide-y divide-line lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* MR35 & Self-Report Setup */}
          <div className="lg:col-span-5 p-5 space-y-3.5 bg-surface   ">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-num inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-heading">
                <Crosshair size={13} weight="bold" />
                <span>SOLO ARENA // MR35 全场同步免 BP</span>
              </span>
              <span className="font-mono-num text-[10px] text-body">
                无需地图 BP · 直接开打
              </span>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="duel-rule-note"
                className="font-mono-num block text-[11px] font-semibold text-body"
              >
                单局胜负规则（默认 MR35 先拿 35 分）
              </label>
              <input
                id="duel-rule-note"
                type="text"
                maxLength={48}
                disabled={!isHost || duel.started}
                value={duelRuleDraft}
                onFocus={() => setDuelRuleFocused(true)}
                onChange={(e) => setDuelRuleDraft(e.target.value)}
                onBlur={handleDuelRuleCommit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur();
                }}
                className="w-full rounded-none border border-line bg-inset px-3 py-2 text-sm font-bold text-heading outline-none transition focus:border-accent disabled:opacity-65"
              />
              <div className="flex flex-wrap gap-1.5">
                {DUEL_PRESET_RULES.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={!isHost || duel.started}
                    onClick={() =>
                      void sendAction('duel:updateConfig', { ruleNote: preset })
                    }
                    className={`font-mono-num rounded-none border px-2 py-0.5 text-[10px] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      duel.config.ruleNote === preset
                        ? 'border-line-strong bg-wash/15 text-positive font-bold'
                        : 'border-line bg-wash/4 text-body hover:border-line'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-none border border-line bg-inset px-3 py-2.5 text-xs">
              <div>
                <div className="font-semibold text-heading">选手自助报分 + 对手确认</div>
                <div className="text-[10px] text-body">
                  开启后台上选手可自填比分，对手点确认生效（房主随时可录分/仲裁）
                </div>
              </div>
              <button
                type="button"
                disabled={!isHost || duel.started}
                onClick={() =>
                  void sendAction('duel:updateConfig', {
                    allowPlayerReport: !duel.config.allowPlayerReport
                  })
                }
                className={`font-mono-num shrink-0 rounded-none border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer disabled:opacity-60 ${
                  duel.config.allowPlayerReport
                    ? 'border-line-strong bg-wash/20 text-positive'
                    : 'border-line bg-wash/5 text-body'
                }`}
              >
                {duel.config.allowPlayerReport ? '已开启' : '仅房主'}
              </button>
            </div>
          </div>

          {/* Swiss Rules & Stage Controls */}
          <div className="lg:col-span-4 p-5 space-y-3.5 bg-inset">
            <div className="font-mono-num flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-team-a">
              <Crosshair size={13} weight="bold" />
              <span>SWISS SEEDING // 瑞士轮与种子设置</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-none border border-line bg-surface p-2.5 space-y-1">
                <div className="text-[10px] text-body">瑞士轮轮数</div>
                <div className="flex items-center justify-between gap-2">
                  <select
                    aria-label="瑞士轮总轮数"
                    disabled={!isHost || duel.started}
                    value={duel.config.totalRounds}
                    onChange={(e) =>
                      void sendAction('duel:updateConfig', {
                        totalRounds: Number.parseInt(e.target.value, 10),
                        autoRounds: false
                      })
                    }
                    className="font-mono-num rounded border border-line bg-inset px-2 py-1 text-xs font-bold text-heading outline-none disabled:opacity-60"
                  >
                    {[1, 2, 3, 4, 5, 6, 7].map((r) => (
                      <option key={r} value={r}>
                        {r} 轮
                      </option>
                    ))}
                  </select>
                  {isHost && !duel.started ? (
                    <button
                      type="button"
                      onClick={() =>
                        void sendAction('duel:updateConfig', { autoRounds: true })
                      }
                      className={`font-mono-num rounded px-1.5 py-0.5 text-[10px] font-bold cursor-pointer ${
                        duel.config.autoRounds
                          ? 'bg-wash/20 text-team-a'
                          : 'bg-wash/6 text-body hover:text-heading'
                      }`}
                    >
                      推荐({getRecommendedSwissRounds(state.players.length)})
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="rounded-none border border-line bg-surface p-2.5 space-y-1">
                <div className="text-[10px] text-body">首轮配对依据</div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    disabled={!isHost || duel.started}
                    onClick={() =>
                      void sendAction('duel:updateConfig', { seedingMode: 'elo' })
                    }
                    className={`flex-1 rounded py-1 text-[11px] font-bold cursor-pointer disabled:opacity-60 ${
                      duel.config.seedingMode === 'elo'
                        ? 'bg-team-a text-ink'
                        : 'bg-wash/6 text-body'
                    }`}
                  >
                    5E 种子
                  </button>
                  <button
                    type="button"
                    disabled={!isHost || duel.started}
                    onClick={() =>
                      void sendAction('duel:updateConfig', { seedingMode: 'random' })
                    }
                    className={`flex-1 rounded py-1 text-[11px] font-bold cursor-pointer disabled:opacity-60 ${
                      duel.config.seedingMode === 'random'
                        ? 'bg-warning text-ink'
                        : 'bg-wash/6 text-body'
                    }`}
                  >
                    随机
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-none border border-line-strong bg-wash/[0.06] px-3 py-2 text-[11px] leading-relaxed text-team-a">
              所有参赛选手开赛统一从{' '}
              <strong className="font-mono-num text-heading">{DUEL_START_RATING}</strong>{' '}
              单挑排位分起步；5E ELO 仅作为首轮种子排名与高分/低分对位依据。
            </div>
          </div>

          {/* Launch Box */}
          <div className="lg:col-span-3 p-5 flex flex-col justify-between gap-3 bg-inset">
            <div className="space-y-1.5">
              <div className="font-mono-num text-[11px] font-bold tracking-wider text-positive">
                RATING // 统一起跑线算分
              </div>
              <p className="text-xs leading-relaxed text-body">
                每轮所有对局同步并排开打，实时联动{' '}
                <strong className="text-heading">瑞士轮战绩池图</strong>；每次录分后依据
                <strong className="text-positive">分差倍率</strong>
                全自动实时结算排位分涨跌。
              </p>
            </div>

            <button
              type="button"
              disabled={!isHost || !ready}
              onClick={handleStartDraft}
              className={`font-display inline-flex w-full items-center justify-center gap-2 rounded-none px-4 py-3 text-xs font-bold tracking-wider transition  ${
                ready && isHost
                  ? 'bg-accent text-ink shadow-none hover:bg-accent cursor-pointer'
                  : 'border border-line bg-wash/5 text-body cursor-not-allowed'
              }`}
            >
              <Play size={14} weight="fill" />
              <span>
                {duel.started
                  ? '进入 1v1 瑞士轮赛场'
                  : isHost
                  ? ready
                    ? unreadyCount > 0
                      ? `开启 1v1 单挑排位 (${state.players.length}人 · ${unreadyCount}未准备)`
                      : `确定人数并开启 1v1 排位 (${state.players.length} 人)`
                    : `至少需 2 名参赛选手 (${state.players.length}/${maxPlayers})`
                  : `等待房主开启 1v1 排位 (${state.players.length} 人)`}
              </span>
            </button>
          </div>
        </div>
      ) : (
        /* VS Grid for 5v5 BO3/BO5 */
        <div className="grid grid-cols-1 divide-y divide-line lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* Team A */}
        <div className="lg:col-span-4 bg-surface    p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-num text-[11px] font-bold tracking-wider text-team-a">
              CAPTAIN A // TEAM A
            </span>
            <span className="font-mono-num rounded border border-line bg-wash/5 px-2 py-0.5 text-[10px] font-semibold text-body">
              {state.room.firstPickTeam === 'A' ? '1ST PICK' : '2ND PICK'} ·{' '}
              {state.room.firstVetoTeam === 'A' ? '1ST BAN' : '2ND BAN'}
            </span>
          </div>

          <input
            type="text"
            maxLength={28}
            value={teamADraft}
            readOnly={!isHost}
            disabled={!isHost}
            aria-label="Team A 队名"
            onFocus={() => setTeamAFocused(true)}
            onChange={(e) => setTeamADraft(e.target.value)}
            onBlur={() => handleTeamCommit('A')}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
            className="font-display w-full rounded-none border border-transparent bg-transparent px-1 py-1 text-2xl font-bold uppercase text-heading outline-none transition enabled:hover:border-line enabled:focus:border-line-strong enabled:focus:bg-inset"
          />

          <div className="flex items-center justify-between text-xs text-body">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Star size={14} weight="fill" className="text-team-a" />
              <span>{capA ? capA.name : '未指定队长 A'}</span>
            </span>
            {capA ? (
              <span className="font-mono-num font-bold text-team-a">{capA.elo} ELO</span>
            ) : null}
          </div>
        </div>

        {/* Center Toss & Launch */}
        <div className="lg:col-span-4 bg-inset p-5 flex flex-col items-center justify-center gap-3.5 text-center">
          <button
            type="button"
            disabled={!isHost || state.draft.started}
            onClick={handleCoinFlip}
            className="group inline-flex items-center gap-3 rounded-none border border-line bg-elevated px-4 py-2.5 text-xs font-bold text-heading transition hover:border-accent/50 hover:bg-hover  disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <span
              className={`inline-flex h-9 w-9 items-center justify-center rounded-full border border-accent/60 bg-accent/20 text-heading ${
                coinAnimating ? 'coin-flip-anim' : ''
              }`}
            >
              <Coins size={18} weight="fill" />
            </span>
            <span className="font-display tracking-wide">
              {coinAnimating ? '抛硬币判定中...' : '抛硬币决先手'}
            </span>
          </button>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={!isHost || state.draft.started}
              onClick={() => void sendAction('order:swap', { target: 'pick' })}
              className="inline-flex items-center gap-1 rounded-none border border-line bg-wash/4 px-2.5 py-1.5 text-[11px] font-medium text-body transition hover:bg-wash/10 hover:text-heading disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              <ArrowsLeftRight size={12} />
              <span>换选人先手</span>
            </button>
            <button
              type="button"
              disabled={!isHost || state.veto.started}
              onClick={() => void sendAction('order:swap', { target: 'veto' })}
              className="inline-flex items-center gap-1 rounded-none border border-line bg-wash/4 px-2.5 py-1.5 text-[11px] font-medium text-body transition hover:bg-wash/10 hover:text-heading disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              <ArrowsLeftRight size={12} />
              <span>换 BP 先手</span>
            </button>
          </div>

          {state.room.coinResult ? (
            <div className="font-mono-num w-full rounded-none border border-accent/30 bg-accent/10 px-3 py-1.5 text-[11px] font-medium text-heading">
              {state.room.coinResult}
            </div>
          ) : null}

          <button
            type="button"
            disabled={!isHost || !ready}
            onClick={handleStartDraft}
            className={`font-display inline-flex w-full items-center justify-center gap-2 rounded-none px-4 py-2.5 text-xs font-bold tracking-wider transition  ${
              ready && isHost
                ? 'bg-accent text-ink shadow-none hover:bg-accent cursor-pointer'
                : 'border border-line bg-wash/5 text-body cursor-not-allowed'
            }`}
          >
            <Play size={14} weight="fill" />
            <span>
              {isHost
                ? ready
                  ? unreadyCount > 0
                    ? `开启 5EPL 队长选人 (${unreadyCount} 人未准备)`
                    : '开启 5EPL 队长选人'
                  : `需满 10 人并指定双队长 (${state.players.length}/10)`
                : '等待房主开启 5EPL 选人'}
            </span>
          </button>
        </div>

        {/* Team B */}
        <div className="lg:col-span-4 bg-surface    p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-num text-[11px] font-bold tracking-wider text-heading">
              CAPTAIN B // TEAM B
            </span>
            <span className="font-mono-num rounded border border-line bg-wash/5 px-2 py-0.5 text-[10px] font-semibold text-body">
              {state.room.firstPickTeam === 'B' ? '1ST PICK' : '2ND PICK'} ·{' '}
              {state.room.firstVetoTeam === 'B' ? '1ST BAN' : '2ND BAN'}
            </span>
          </div>

          <input
            type="text"
            maxLength={28}
            value={teamBDraft}
            readOnly={!isHost}
            disabled={!isHost}
            aria-label="Team B 队名"
            onFocus={() => setTeamBFocused(true)}
            onChange={(e) => setTeamBDraft(e.target.value)}
            onBlur={() => handleTeamCommit('B')}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
            className="font-display w-full rounded-none border border-transparent bg-transparent px-1 py-1 text-2xl font-bold uppercase text-heading outline-none transition enabled:hover:border-line enabled:focus:border-warning enabled:focus:bg-inset"
          />

          <div className="flex items-center justify-between text-xs text-body">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Star size={14} weight="fill" className="text-heading" />
              <span>{capB ? capB.name : '未指定队长 B'}</span>
            </span>
            {capB ? (
              <span className="font-mono-num font-bold text-heading">{capB.elo} ELO</span>
            ) : null}
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
