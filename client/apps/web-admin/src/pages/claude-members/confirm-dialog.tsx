// 1:1 移植自 claude-design-test01/components/members_dialogs.jsx: ConfirmDialog

import { ClaudeIcon, type ClaudeIconName } from '../../components/claude-icon';
import { STRINGS } from '../../data/claude-demo-data';

import { Modal } from './modal';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm?: () => void;
  title?: string;
  message?: string;
  confirmLabel?: string;
  confirmTone?: 'brand' | 'danger';
  icon?: string;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel,
  confirmTone = 'brand',
  icon = 'help',
}: ConfirmDialogProps) {
  const toneMap: Record<'brand' | 'danger', string> = {
    brand: 'btn--primary',
    danger: 'btn--danger',
  };
  if (!open) return null;
  // 原型用 window.__lang_cancel — 这里直接取 STRINGS.zh.cancel（i18n 简化）
  const cancelLabel = STRINGS.zh.cancel;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title ?? ''}
      width={440}
      footer={
        <>
          <button className="btn btn--ghost" onClick={onClose}>
            {cancelLabel}
          </button>
          <button
            className={'btn ' + (toneMap[confirmTone] ?? 'btn--primary')}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            flexShrink: 0,
            background: confirmTone === 'danger' ? 'var(--danger-bg)' : 'var(--warning-bg)',
            color: confirmTone === 'danger' ? 'var(--danger)' : 'var(--warning)',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <ClaudeIcon name={icon as ClaudeIconName} size={18} />
        </div>
        <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--fg-muted)', lineHeight: 1.6 }}>
          {message}
        </p>
      </div>
    </Modal>
  );
}
