import { useState, type FormEvent } from 'react';
import { Eye, EyeSlash, Key, ShieldCheck } from '@phosphor-icons/react';
import { ModalShell } from '../../components/common/ModalShell';
import { useMatchStore } from '../../store/useMatchStore';

interface AdminAuthModalProps {
  onClose: () => void;
}

export function AdminAuthModal({ onClose }: AdminAuthModalProps) {
  const authenticateAdmin = useMatchStore((s) => s.authenticateAdmin);
  const setAdminDrawerOpen = useMatchStore((s) => s.setAdminDrawerOpen);

  const [adminKey, setAdminKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || !adminKey.trim()) return;
    setSubmitting(true);
    try {
      const ok = await authenticateAdmin(adminKey);
      if (ok) {
        onClose();
        setAdminDrawerOpen(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      title="管理员密钥提权"
      subtitle="验证密钥后立即解锁超级裁判控制台与全房间管理权限"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-none border border-line bg-wash/5 px-3.5 py-1.5 text-xs font-semibold text-heading transition hover:bg-wash/10 cursor-pointer"
          >
            取消
          </button>
          <button
            type="submit"
            form="admin-auth-modal-form"
            disabled={submitting || !adminKey.trim()}
            className="inline-flex items-center gap-1.5 rounded-none bg-signal px-4 py-1.5 text-xs font-bold text-ink transition hover:bg-signal disabled:opacity-50 cursor-pointer"
          >
            <ShieldCheck size={14} weight="bold" />
            <span>{submitting ? '验证中...' : '激活管理员模式'}</span>
          </button>
        </>
      }
    >
      <form id="admin-auth-modal-form" onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div className="rounded-none border border-line-strong bg-wash/10 p-3 text-xs leading-relaxed text-signal">
          提权成功后权限仅保存在当前服务端加密会话中，浏览器不会缓存明文密钥。
        </div>

        <div>
          <label
            htmlFor="modal-admin-key"
            className="font-mono-num mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-body"
          >
            <Key size={13} weight="bold" className="text-signal" />
            <span>ADMIN KEY / 管理员密钥</span>
          </label>
          <div className="flex overflow-hidden rounded-none border border-line bg-inset focus-within:border-line-strong transition">
            <input
              id="modal-admin-key"
              type={showKey ? 'text' : 'password'}
              required
              autoFocus
              maxLength={128}
              value={adminKey}
              onChange={(e) => setAdminKey(e.target.value)}
              placeholder="输入服务器配置的 ADMIN_KEY"
              className="font-mono-num min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-sm text-heading placeholder-muted outline-none"
            />
            <button
              type="button"
              onClick={() => setShowKey((prev) => !prev)}
              aria-label={showKey ? '隐藏密钥' : '显示密钥'}
              className="inline-flex items-center gap-1 border-l border-line bg-wash/4 px-3 text-xs text-body hover:bg-wash/8 hover:text-heading cursor-pointer"
            >
              {showKey ? <EyeSlash size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
}
