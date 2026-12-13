import { useEffect, useState, type FormEvent } from 'react';
import { Megaphone, ShieldCheck, Trash } from '@phosphor-icons/react';
import { useMatchStore } from '../../store/useMatchStore';
import type { PublicRoomState } from '../../types/match';

interface AdminBroadcastTabProps {
  state: PublicRoomState;
}

function formatTs(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString('zh-CN', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  } catch {
    return '--:--:--';
  }
}

export function AdminBroadcastTab({ state }: AdminBroadcastTabProps) {
  const sendAction = useMatchStore((s) => s.sendAction);
  const [bannerText, setBannerText] = useState(state.adminControl.refereeBanner || '');

  useEffect(() => {
    setBannerText(state.adminControl.refereeBanner || '');
  }, [state.adminControl.refereeBanner]);

  const handlePublishBanner = async (e: FormEvent) => {
    e.preventDefault();
    await sendAction('admin:setBanner', { message: bannerText.trim() });
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={(e) => void handlePublishBanner(e)}
        className="rounded-none border border-line bg-inset p-3.5 space-y-2.5"
      >
        <div className="font-mono-num flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-heading">
          <Megaphone size={13} weight="fill" />
          <span>全房置顶裁判公告横幅</span>
        </div>
        <textarea
          rows={2}
          maxLength={140}
          value={bannerText}
          onChange={(e) => setBannerText(e.target.value)}
          placeholder="输入全房广播公告（例如：等 A 队狙击手重启 Steam，暂停 2 分钟）"
          className="w-full resize-none rounded-none border border-line bg-surface px-3 py-2 text-xs text-heading placeholder-muted outline-none focus:border-warning"
        />
        <div className="flex items-center justify-end gap-2">
          {state.adminControl.refereeBanner ? (
            <button
              type="button"
              onClick={() => void sendAction('admin:setBanner', { message: '' })}
              className="end-delete inline-flex items-center gap-1 rounded-none border border-line bg-wash/5 px-2.5 py-1.5 text-xs text-body hover:bg-wash/12 cursor-pointer"
            >
              <Trash size={12} />
              <span>撤下公告</span>
            </button>
          ) : null}
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-none bg-warning px-3 py-1.5 text-xs font-bold text-ink hover:bg-warning cursor-pointer"
          >
            <Megaphone size={13} weight="bold" />
            <span>发布公告</span>
          </button>
        </div>
      </form>

      <div className="rounded-none border border-line bg-inset p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-body">
            实时审计日志 ({state.auditLog.length})
          </span>
          <span className="text-[10px] text-muted">全房透明可查</span>
        </div>

        {state.auditLog.length === 0 ? (
          <div className="py-6 text-center text-xs text-muted">暂无管理员干涉记录</div>
        ) : (
          <div className="max-h-[48vh] space-y-2 overflow-y-auto pr-1">
            {state.auditLog.map((item) => (
              <div
                key={item.id}
                className="rounded-none border border-line bg-surface px-3 py-2 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded bg-wash/20 px-1.5 py-0.5 text-[10px] font-bold text-signal">
                    <ShieldCheck size={11} weight="fill" />
                    {item.action}
                  </span>
                  <span className="font-mono-num text-[10px] text-muted">
                    {formatTs(item.ts)}
                  </span>
                </div>
                <div className="text-xs text-heading leading-relaxed">{item.detail}</div>
                <div className="text-[10px] text-body">操作人：{item.actorName}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
