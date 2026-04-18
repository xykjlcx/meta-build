// 1:1 移植自 claude-design-test01/components/members_dialogs.jsx: DepartmentEditor

import { useEffect, useState } from 'react';

import { ClaudeIcon } from '../../components/claude-icon';
import type { STRINGS } from '../../data/claude-demo-data';

import { DeptPicker, Field, Modal } from './modal';
import type { Department, DepartmentWithCount, Lang, Member } from './types';

type T = typeof STRINGS.zh;

interface DepartmentEditorProps {
  open: boolean;
  onClose: () => void;
  onSave: (d: DeptFormState) => void;
  dept: Department | null;
  parent: Department | null;
  departments: DepartmentWithCount[];
  members: Member[];
  lang: Lang;
  t: T;
}

export interface DeptFormState {
  id?: string;
  name_zh: string;
  name_en: string;
  parent: string | null;
  leader_id: number | null;
}

export function DepartmentEditor({
  open,
  onClose,
  onSave,
  dept,
  parent,
  departments,
  members,
  lang,
  t,
}: DepartmentEditorProps) {
  const isEdit = !!dept;
  const [form, setForm] = useState<DeptFormState>({
    name_zh: '',
    name_en: '',
    parent: parent ? parent.id : 'root',
    leader_id: null,
  });

  useEffect(() => {
    if (!open) return;
    if (dept) {
      setForm({ ...dept });
    } else {
      setForm({
        name_zh: '',
        name_en: '',
        parent: parent ? parent.id : 'root',
        leader_id: null,
      });
    }
  }, [open, dept, parent]);

  const update = <K extends keyof DeptFormState>(k: K, v: DeptFormState[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const handleSave = () => {
    if (!form.name_zh || !form.name_en) return;
    onSave(form);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? t.edit_dept : t.new_dept}
      width={520}
      footer={
        <>
          <button className="btn btn--ghost" onClick={onClose}>
            {t.cancel}
          </button>
          <button
            className="btn btn--primary"
            onClick={handleSave}
            disabled={!form.name_zh || !form.name_en}
          >
            <ClaudeIcon name="check" size={13} /> {isEdit ? t.save_changes : t.create}
          </button>
        </>
      }
    >
      <div className="form-grid">
        <Field label={t.dept_name_zh} required>
          <input
            className="input"
            value={form.name_zh || ''}
            onChange={(e) => update('name_zh', e.target.value)}
          />
        </Field>
        <Field label={t.dept_name_en} required>
          <input
            className="input"
            value={form.name_en || ''}
            onChange={(e) => update('name_en', e.target.value)}
          />
        </Field>
        <Field label={t.parent_dept} full>
          <DeptPicker
            value={form.parent ?? 'root'}
            excludeId={isEdit && dept ? dept.id : null}
            onChange={(v) => update('parent', v)}
            departments={departments}
            lang={lang}
          />
        </Field>
        <Field label={t.dept_leader} full>
          <select
            className="select"
            style={{ width: '100%' }}
            value={form.leader_id ?? ''}
            onChange={(e) => update('leader_id', e.target.value ? parseInt(e.target.value, 10) : null)}
          >
            <option value="">{lang === 'zh' ? '未指定' : 'Unassigned'}</option>
            {members
              .filter((m) => m.status === 'active')
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {lang === 'zh' ? m.name_zh : m.name_en} · {m.email}
                </option>
              ))}
          </select>
        </Field>
      </div>
    </Modal>
  );
}
