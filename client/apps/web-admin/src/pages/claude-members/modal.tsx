// 1:1 移植自 claude-design-test01/components/members_dialogs.jsx 的 Modal / Field
// className / inline style 全部保留原样，只做 window.React/ReactDOM 去依赖 + TS 类型

import { useEffect, useMemo, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { ClaudeIcon, type ClaudeIconName } from '../../components/claude-icon';

import type { DepartmentWithCount, Lang } from './types';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
}

export function Modal({ open, onClose, title, children, footer, width = 520 }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <>
      <div className="modal__mask" onClick={onClose} />
      <div className="modal" style={{ width }}>
        <header className="modal__header">
          <h3>{title}</h3>
          <button className="btn btn--ghost btn--icon btn--sm" onClick={onClose}>
            <ClaudeIcon name="x" size={14} />
          </button>
        </header>
        <div className="modal__body">{children}</div>
        {footer && <footer className="modal__footer">{footer}</footer>}
      </div>
    </>,
    document.body,
  );
}

interface FieldProps {
  label: ReactNode;
  error?: string;
  required?: boolean;
  full?: boolean;
  children: ReactNode;
}

export function Field({ label, error, required, full, children }: FieldProps) {
  return (
    <div style={{ gridColumn: full ? '1 / -1' : 'auto' }}>
      <label className="form-label">
        {label} {required && <span style={{ color: 'var(--danger)' }}>*</span>}
      </label>
      {children}
      {error && (
        <div style={{ color: 'var(--danger)', fontSize: 11, marginTop: 4 }}>{error}</div>
      )}
    </div>
  );
}

// ---------- Department Picker ----------

interface DeptPickerProps {
  value: string;
  onChange: (id: string) => void;
  departments: DepartmentWithCount[];
  lang: Lang;
  excludeId?: string | null;
}

export function DeptPicker({
  value,
  onChange,
  departments,
  lang,
  excludeId = null,
}: DeptPickerProps) {
  // Can't move a dept into itself or its own descendant
  const disabledIds = useMemo(() => {
    if (!excludeId) return new Set<string>();
    const bad = new Set<string>([excludeId]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const d of departments) {
        if (d.parent && bad.has(d.parent) && !bad.has(d.id)) {
          bad.add(d.id);
          grew = true;
        }
      }
    }
    return bad;
  }, [departments, excludeId]);

  return (
    <div className="dept-picker">
      {departments.map((d) => {
        const iconName: ClaudeIconName = d.depth === 0 ? 'org' : d.depth === 1 ? 'building' : 'users';
        return (
          <button
            key={d.id}
            type="button"
            disabled={disabledIds.has(d.id)}
            className={'dept-picker__item' + (value === d.id ? ' dept-picker__item--active' : '')}
            style={{ paddingLeft: 12 + d.depth * 18 }}
            onClick={() => !disabledIds.has(d.id) && onChange(d.id)}
          >
            <ClaudeIcon name={iconName} size={13} />
            <span>{lang === 'zh' ? d.name_zh : d.name_en}</span>
            <span className="dept-picker__count">{d.count}</span>
            {value === d.id && (
              <ClaudeIcon
                name="check"
                size={13}
                style={{ color: 'var(--brand)', marginLeft: 'auto' }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
