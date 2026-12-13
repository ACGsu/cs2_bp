import { CheckCircle, Info, Warning, X, XCircle } from '@phosphor-icons/react';
import { useMatchStore } from '../../store/useMatchStore';
import type { ToastType } from '../../types/match';

const TOAST_STYLES: Record<
  ToastType,
  { border: string; text: string; Icon: typeof Info }
> = {
  info: {
    border: 'border-l-accent',
    text: 'text-team-a',
    Icon: Info
  },
  success: {
    border: 'border-l-line-strong',
    text: 'text-positive',
    Icon: CheckCircle
  },
  warn: {
    border: 'border-l-warning',
    text: 'text-heading',
    Icon: Warning
  },
  error: {
    border: 'border-l-warning',
    text: 'text-heading',
    Icon: XCircle
  }
};

export function ToastStack() {
  const toasts = useMatchStore((s) => s.toasts);
  const dismissToast = useMatchStore((s) => s.dismissToast);

  if (!toasts.length) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none max-w-[calc(100vw-2rem)] sm:max-w-sm"
      aria-live="polite"
    >
      {toasts.map((item) => {
        const meta = TOAST_STYLES[item.type] || TOAST_STYLES.info;
        const Icon = meta.Icon;
        return (
          <div
            key={item.id}
            className={`toast-enter ${item.type === 'error' || item.type === 'warn' ? 'end-warning' : ''} pointer-events-auto flex items-center gap-2.5 rounded-none border border-line border-l-4 ${meta.border} bg-elevated/95  px-3.5 py-2.5 shadow-none`}
          >
            <Icon size={17} weight="fill" className={`shrink-0 ${meta.text}`} />
            <span className="flex-1 text-xs font-medium leading-snug text-heading">
              {item.message}
            </span>
            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              aria-label="关闭通知"
              className="shrink-0 rounded p-0.5 text-body transition hover:bg-wash/10 hover:text-heading cursor-pointer"
            >
              <X size={13} weight="bold" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
