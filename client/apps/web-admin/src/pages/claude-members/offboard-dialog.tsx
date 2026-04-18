// 1:1 移植自 claude-design-test01/components/members_dialogs.jsx: OffboardDialog

import { useEffect, useState } from 'react';

import { ClaudeIcon } from '../../components/claude-icon';
import type { STRINGS } from '../../data/claude-demo-data';

import { Field, Modal } from './modal';
import type { Lang, Member, OffboardPayload } from './types';

type T = typeof STRINGS.zh;

interface OffboardDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (payload: OffboardPayload) => void;
  members: Member[];
  lang: Lang;
  t: T;
}

export function OffboardDialog({
  open,
  onClose,
  onConfirm,
  members,
  lang,
  t,
}: OffboardDialogProps) {
  const [reason, setReason] = useState('resigned');
  const [effective, setEffective] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  useEffect(() => {
    if (open) {
      setReason('resigned');
      setEffective(new Date().toISOString().slice(0, 10));
      setNote('');
    }
  }, [open]);
  const count = members.length;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t.offboard_title}
      width={540}
      footer={
        <>
          <button className="btn btn--ghost" onClick={onClose}>
            {t.cancel}
          </button>
          <button
            className="btn btn--danger"
            onClick={() => onConfirm({ reason, effective, note })}
          >
            <ClaudeIcon name="check" size={13} /> {t.confirm_offboard}
          </button>
        </>
      }
    >
      <div className="offboard-list">
        {members.slice(0, 5).map((m) => (
          <div key={m.id} className="offboard-item">
            <div className="avatar avatar--sm" style={{ background: m.color }}>
              {m.initials}
            </div>
            <span>{lang === 'zh' ? m.name_zh : m.name_en}</span>
            <span style={{ color: 'var(--fg-subtle)', fontSize: 11 }}>{m.email}</span>
          </div>
        ))}
        {count > 5 && (
          <div style={{ fontSize: 12, color: 'var(--fg-subtle)', padding: '6px 10px' }}>
            {lang === 'zh' ? `还有 ${count - 5} 位成员…` : `and ${count - 5} more…`}
          </div>
        )}
      </div>

      <div className="form-grid" style={{ marginTop: 16 }}>
        <Field label={t.reason}>
          <select
            className="select"
            style={{ width: '100%' }}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          >
            <option value="resigned">{lang === 'zh' ? '主动离职' : 'Resigned'}</option>
            <option value="terminated">{lang === 'zh' ? '解除合同' : 'Terminated'}</option>
            <option value="retired">{lang === 'zh' ? '退休' : 'Retired'}</option>
            <option value="contract_end">{lang === 'zh' ? '合同到期' : 'Contract end'}</option>
            <option value="other">{lang === 'zh' ? '其他' : 'Other'}</option>
          </select>
        </Field>
        <Field label={t.effective_date}>
          <input
            type="date"
            className="input"
            value={effective}
            onChange={(e) => setEffective(e.target.value)}
          />
        </Field>
        <Field label={t.handover_note} full>
          <textarea
            className="input"
            rows={3}
            style={{ width: '100%', padding: 10, resize: 'vertical', minHeight: 72 }}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={lang === 'zh' ? '交接说明、遗留事项……' : 'Handover notes, open items…'}
          />
        </Field>
      </div>

      <div className="callout callout--danger">
        <ClaudeIcon name="lock" size={13} />
        {lang === 'zh'
          ? '离职后成员将被立即停用,所有权限撤销,但相关数据(申请单、审批记录等)会被保留。此操作不可撤销。'
          : 'The member will be immediately disabled and all permissions revoked. All historical data is retained. This cannot be undone.'}
      </div>
    </Modal>
  );
}
