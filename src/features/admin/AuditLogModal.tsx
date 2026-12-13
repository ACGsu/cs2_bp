import { ClipboardText, ShieldCheck } from '@phosphor-icons/react';
import { ModalShell } from '../../components/common/ModalShell';
import { useMatchStore } from '../../store/useMatchStore';

interface AuditLogModalProps {
  onClose: () => void;
}

function formatLogTime(ts: number): string {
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

export function AuditLogModal({ onClose }: AuditLogModalProps) {
  const serverState = useMatchStore((s) => s.serverState);
  const logs = serverState?.auditLog || [];

  return (
    <ModalShell
      title="裁判操作审计日志"
      subtitle={`房间 #${serverState?.roomId || ''} · 所有管理员强制干涉均向全房透明记录`}
      wide
      onClose={onClose}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="rounded-none bg-accent px-4 py-1.5 text-xs font-bold text-ink hover:bg-accent cursor-pointer"
        >
          关闭
        </button>
      }
    >
      {logs.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-10 text-center text-xs text-body">
          <ClipboardText size={32} className="text-muted" />
          <span>当前房间尚无管理员强制干涉记录</span>
        </div>
      ) : (
        <div className="max-h-[58vh] space-y-2 overflow-y-auto pr-1">
          {logs.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-1 rounded-none border border-line bg-inset px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded bg-wash/20 px-1.5 py-0.5 text-[10px] font-bold text-signal">
                    <ShieldCheck size={11} weight="fill" />
                    {item.action}
                  </span>
                  <span className="text-xs font-semibold text-heading">{item.actorName}</span>
                </div>
                <p className="text-xs leading-relaxed text-body">{item.detail}</p>
              </div>
              <span className="font-mono-num shrink-0 text-[11px] text-muted">
                {formatLogTime(item.ts)}
              </span>
            </div>
          ))}
        </div>
      )}
    </ModalShell>
  );
}
