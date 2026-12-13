import { useState } from 'react';
import { getMaxPlayers } from '../../constants/game';
import { useMatchStore } from '../../store/useMatchStore';
import { ModalShell } from '../common/ModalShell';

interface BulkImportModalProps {
  onClose: () => void;
}

export function BulkImportModal({ onClose }: BulkImportModalProps) {
  const serverState = useMatchStore((s) => s.serverState);
  const sendAction = useMatchStore((s) => s.sendAction);
  const maxPlayers = getMaxPlayers(serverState);

  const initialText = serverState
    ? serverState.players.map((p) => `${p.name}, ${p.elo}, ${p.role}`).join('\n')
    : '';
  const [text, setText] = useState(initialText);
  const [submitting, setSubmitting] = useState(false);

  const handleImport = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await sendAction('player:bulkImport', { text });
      if (res.ok) {
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      title={`批量导入参赛名单（最多 ${maxPlayers} 人）`}
      subtitle="每行格式：玩家ID, ELO分数(500~4000), 擅长位置"
      wide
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
            onClick={() => void handleImport()}
            className="rounded-none bg-accent px-4 py-1.5 text-xs font-bold text-ink transition hover:bg-accent  cursor-pointer disabled:opacity-50"
          >
            确认导入名单
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-xs leading-relaxed text-body">
          支持逗号或 Tab 分隔；已入房且昵称匹配的在线玩家将自动保留身份绑定与头像，导入后进度将重置到大厅阶段。
        </p>
        <textarea
          rows={10}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="例如：Kn1ght24, 2480, IGL 指挥"
          className="font-mono-num w-full rounded-none border border-line bg-inset p-3 text-xs leading-relaxed text-heading placeholder-muted outline-none transition focus:border-accent"
        />
      </div>
    </ModalShell>
  );
}
