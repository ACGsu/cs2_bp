import { useState } from 'react';
import { ArrowCounterClockwise, Check } from '@phosphor-icons/react';
import { ALL_CS2_MAPS } from '../../constants/maps';
import { useMatchStore } from '../../store/useMatchStore';
import { ModalShell } from '../common/ModalShell';

interface MapPoolModalProps {
  onClose: () => void;
}

export function MapPoolModal({ onClose }: MapPoolModalProps) {
  const serverState = useMatchStore((s) => s.serverState);
  const sendAction = useMatchStore((s) => s.sendAction);
  const pushToast = useMatchStore((s) => s.pushToast);

  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    serverState ? [...serverState.activeMapIds] : []
  );
  const [submitting, setSubmitting] = useState(false);

  const selectedSet = new Set(selectedIds);

  const toggleMap = (mapId: string) => {
    if (selectedSet.has(mapId)) {
      setSelectedIds((prev) => prev.filter((id) => id !== mapId));
      return;
    }
    if (selectedIds.length >= 7) {
      pushToast('BP 地图池需保持 7 张地图', 'warn');
      return;
    }
    setSelectedIds((prev) => [...prev, mapId]);
  };

  const resetDefaultPool = () => {
    setSelectedIds(ALL_CS2_MAPS.filter((m) => m.activeDefault).map((m) => m.id));
  };

  const handleSave = async () => {
    if (selectedIds.length !== 7 || submitting) return;
    setSubmitting(true);
    try {
      const orderedIds = ALL_CS2_MAPS.filter((m) => selectedSet.has(m.id)).map((m) => m.id);
      const res = await sendAction('maps:setPool', { mapIds: orderedIds });
      if (res.ok) {
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      title={`ACTIVE DUTY MAP POOL (${selectedIds.length}/7)`}
      subtitle="从 11 张地图中精选正好 7 张用于 BO3 / BO5 地图 BP"
      wide
      onClose={onClose}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={resetDefaultPool}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-heading transition hover:text-heading cursor-pointer"
          >
            <ArrowCounterClockwise size={13} weight="bold" />
            <span>恢复 2026 Major 现役七图</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-none border border-line bg-wash/5 px-3.5 py-1.5 text-xs font-semibold text-heading transition hover:bg-wash/10  cursor-pointer"
            >
              取消
            </button>
            <button
              type="button"
              disabled={selectedIds.length !== 7 || submitting}
              onClick={() => void handleSave()}
              className={`rounded-none px-4 py-1.5 text-xs font-bold transition  ${
                selectedIds.length === 7
                  ? 'bg-accent text-ink hover:bg-accent cursor-pointer'
                  : 'border border-line bg-wash/5 text-body cursor-not-allowed'
              }`}
            >
              保存 ({selectedIds.length}/7)
            </button>
          </div>
        </div>
      }
    >
      <div className="grid max-h-[360px] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3">
        {ALL_CS2_MAPS.map((m) => {
          const checked = selectedSet.has(m.id);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => toggleMap(m.id)}
              className={`map-photo group relative overflow-hidden rounded-none border p-3 text-left transition cursor-pointer ${
                checked
                  ? 'border-accent ring-1 ring-accent/40'
                  : 'border-line hover:border-line'
              }`}
            >
              <img
                src={m.image}
                alt={m.name}
                className={`absolute inset-0 h-full w-full object-cover transition duration-100 ${
                  checked ? 'opacity-50 scale-105' : 'opacity-25 grayscale group-hover:opacity-40'
                }`}
              />
              <div className="map-scrim pointer-events-none absolute inset-0" />

              <div className="relative z-10 flex items-start justify-between gap-2">
                <div>
                  <div className="font-display text-sm font-bold text-heading">{m.name}</div>
                  <div className="mt-0.5 text-[11px] text-body">{m.cn}</div>
                </div>
                <span
                  className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[11px] font-bold transition ${
                    checked
                      ? 'border-accent bg-accent text-ink'
                      : 'border-line bg-black/50 text-transparent'
                  }`}
                >
                  <Check size={12} weight="bold" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </ModalShell>
  );
}
