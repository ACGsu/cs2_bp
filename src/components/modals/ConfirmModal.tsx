import { useState } from 'react';
import { ModalShell } from '../common/ModalShell';

interface ConfirmModalProps {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}

export function ConfirmModal({
  title,
  message,
  confirmLabel = '确认',
  danger = false,
  onConfirm,
  onClose
}: ConfirmModalProps) {
  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      title={title}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-none border border-line bg-wash/5 px-3.5 py-1.5 text-xs font-semibold text-heading transition hover:bg-wash/10  cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleConfirm()}
            className={`rounded-none px-4 py-1.5 text-xs font-bold transition  cursor-pointer disabled:opacity-50 ${
              danger
                ? 'end-delete border'
                : 'bg-accent text-ink hover:bg-accent'
            }`}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-body">{message}</p>
    </ModalShell>
  );
}
