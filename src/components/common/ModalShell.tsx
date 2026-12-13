import { useEffect, type ReactNode } from 'react';
import { X } from '@phosphor-icons/react';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

export function ModalShell({
  title,
  subtitle,
  wide = false,
  onClose,
  children,
  footer
}: ModalShellProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75  p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={`modal-enter esports-panel-elevated w-full rounded-none overflow-hidden ${
          wide ? 'max-w-2xl' : 'max-w-md'
        }`}
      >
        <div className="flex items-center justify-between gap-4 border-b border-line bg-surface/80 px-5 py-4">
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold tracking-wide text-heading truncate">
              {title}
            </h3>
            {subtitle ? <p className="mt-0.5 text-xs text-body">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭弹窗"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-none border border-line bg-wash/5 text-body transition hover:border-line hover:bg-wash/10 hover:text-heading  cursor-pointer"
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        <div className="px-5 py-4">{children}</div>

        {footer ? (
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line bg-inset/70 px-5 py-3.5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
