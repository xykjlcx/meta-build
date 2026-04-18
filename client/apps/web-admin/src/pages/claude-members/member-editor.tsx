// 1:1 移植自 claude-design-test01/components/members_dialogs.jsx: MemberEditor
// className / inline style 全部保留 prototype 原样

import { useEffect, useState } from 'react';

import { ClaudeIcon } from '../../components/claude-icon';
import { STRINGS } from '../../data/claude-demo-data';

import { buildDeptLabel, pickColor } from './helpers';
import { DeptPicker, Field, Modal } from './modal';
import type { DepartmentWithCount, Lang, Member } from './types';

type T = typeof STRINGS.zh;

interface MemberEditorProps {
  open: boolean;
  onClose: () => void;
  onSave: (member: Member) => void;
  member: Member | null;
  departments: DepartmentWithCount[];
  lang: Lang;
  t: T;
}

type FormState = Partial<Member> & Pick<Member, 'name_zh' | 'name_en' | 'email'>;

function defaultForm(): FormState {
  return {
    name_zh: '',
    name_en: '',
    email: '',
    phone: '',
    dept_id: 'pd',
    role: 'member',
    title_zh: '',
    title_en: '',
    employee_no: '',
    status: 'pending',
  };
}

export function MemberEditor({
  open,
  onClose,
  onSave,
  member,
  departments,
  lang,
  t,
}: MemberEditorProps) {
  const isEdit = !!member;
  const [form, setForm] = useState<FormState>(() => (member ? { ...member } : defaultForm()));
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setForm(
      member
        ? { ...member }
        : {
            ...defaultForm(),
            employee_no: 'E' + String(Math.floor(Math.random() * 900) + 100),
          },
    );
    setErrors({});
  }, [open, member]);

  const update = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name_zh) e.name_zh = lang === 'zh' ? '请输入中文姓名' : 'Required';
    if (!form.name_en) e.name_en = lang === 'zh' ? '请输入英文姓名' : 'Required';
    if (!form.email) e.email = lang === 'zh' ? '请输入邮箱' : 'Required';
    else if (!/^\S+@\S+\.\S+$/.test(form.email))
      e.email = lang === 'zh' ? '邮箱格式不正确' : 'Invalid email';
    if (form.phone && !/^[+\d\s-]{6,}$/.test(form.phone))
      e.phone = lang === 'zh' ? '手机号格式不正确' : 'Invalid phone';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    const out: Member = {
      ...(form as Member),
      dept_zh: form.dept_id ? buildDeptLabel(form.dept_id, departments, 'zh') : '',
      dept_en: form.dept_id ? buildDeptLabel(form.dept_id, departments, 'en') : '',
      initials: (form.name_en || form.name_zh)
        .split(' ')
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 2),
      color: form.color || pickColor((form.name_en || form.name_zh || 'x').charCodeAt(0)),
      last: isEdit ? form.last || '—' : '—',
    };
    onSave(out);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? t.edit_member : t.add_member}
      width={600}
      footer={
        <>
          <button className="btn btn--ghost" onClick={onClose}>
            {t.cancel}
          </button>
          <button className="btn btn--primary" onClick={handleSave}>
            <ClaudeIcon name="check" size={13} /> {isEdit ? t.save_changes : t.add_member}
          </button>
        </>
      }
    >
      <div className="form-grid">
        <Field label={t.name_zh} error={errors.name_zh} required>
          <input
            className="input"
            value={form.name_zh}
            onChange={(e) => update('name_zh', e.target.value)}
          />
        </Field>
        <Field label={t.name_en} error={errors.name_en} required>
          <input
            className="input"
            value={form.name_en}
            onChange={(e) => update('name_en', e.target.value)}
          />
        </Field>
        <Field label={t.email_label} error={errors.email} required full>
          <input
            className="input"
            type="email"
            value={form.email}
            onChange={(e) => update('email', e.target.value)}
            placeholder="user@company.com"
          />
        </Field>
        <Field label={t.phone} error={errors.phone}>
          <input
            className="input"
            value={form.phone ?? ''}
            onChange={(e) => update('phone', e.target.value)}
            placeholder="+86 138 0000 0000"
          />
        </Field>
        <Field label={t.employee_no}>
          <input
            className="input"
            style={{ fontFamily: 'var(--font-mono)' }}
            value={form.employee_no ?? ''}
            onChange={(e) => update('employee_no', e.target.value)}
          />
        </Field>
        <Field label={t.title_zh}>
          <input
            className="input"
            value={form.title_zh ?? ''}
            onChange={(e) => update('title_zh', e.target.value)}
            placeholder={lang === 'zh' ? '例如:产品经理' : ''}
          />
        </Field>
        <Field label={t.title_en}>
          <input
            className="input"
            value={form.title_en ?? ''}
            onChange={(e) => update('title_en', e.target.value)}
            placeholder="e.g. Product Manager"
          />
        </Field>
        <Field label={t.dept} full>
          <DeptPicker
            value={form.dept_id ?? 'pd'}
            onChange={(v) => update('dept_id', v)}
            departments={departments}
            lang={lang}
          />
        </Field>
        <Field label={t.role}>
          <select
            className="select"
            style={{ width: '100%' }}
            value={form.role ?? 'member'}
            onChange={(e) => update('role', e.target.value)}
          >
            <option value="super_admin">{t.super_admin}</option>
            <option value="admin">{t.admin}</option>
            <option value="member">{t.member}</option>
            <option value="finance">{t.finance}</option>
            <option value="hr">{t.hr}</option>
          </select>
        </Field>
        <Field label={t.account_status}>
          <select
            className="select"
            style={{ width: '100%' }}
            value={form.status ?? 'pending'}
            onChange={(e) => update('status', e.target.value)}
          >
            <option value="active">{t.active}</option>
            <option value="pending">{t.pending}</option>
            <option value="disabled">{t.disabled}</option>
          </select>
        </Field>
      </div>
      {!isEdit && (
        <div className="callout">
          <ClaudeIcon name="mail" size={13} />{' '}
          {lang === 'zh' ? '创建后会向该邮箱发送激活邮件' : 'An activation email will be sent on create'}
        </div>
      )}
    </Modal>
  );
}
