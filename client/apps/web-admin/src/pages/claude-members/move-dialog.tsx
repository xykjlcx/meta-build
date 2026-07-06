// 1:1 移植自 claude-design-test01/components/members_dialogs.jsx: MoveDialog

import { useEffect, useState } from 'react';

import { ClaudeIcon } from '../../components/claude-icon';
import type { STRINGS } from '../../data/claude-demo-data';

import { DeptPicker, Modal } from './modal';
import type { DepartmentWithCount, Lang } from './types';

type T = typeof STRINGS.zh;

interface MoveDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (targetDeptId: string) => void;
  count: number;
  departments: DepartmentWithCount[];
  lang: Lang;
  t: T;
}

export function MoveDialog({
  open,
  onClose,
  onConfirm,
  count,
  departments,
  lang,
  t,
}: MoveDialogProps) {
  const [target, setTarget] = useState<string>('root');
  useEffect(() => {
    if (open) setTarget('root');
  }, [open]);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t.move_title}
      width={520}
      footer={
        <>
          <button className="btn btn--ghost" onClick={onClose}>
            {t.cancel}
          </button>
          <button className="btn btn--primary" onClick={() => onConfirm(target)}>
            <ClaudeIcon name="check" size={13} /> {t.move_confirm}
          </button>
        </>
      }
    >
      <p style={{ fontSize: 13, color: 'var(--fg-muted)', margin: '0 0 12px' }}>
        {lang === 'zh' ? `将 ${count} 位成员移动到:` : `Move ${count} member(s) to:`}
      </p>
      <DeptPicker value={target} onChange={setTarget} departments={departments} lang={lang} />
    </Modal>
  );
}
