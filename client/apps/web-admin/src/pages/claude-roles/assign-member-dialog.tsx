// AssignMemberDialog —— 从 prototype roles.jsx 445~547 行 1:1 移植

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { ClaudeIcon as Icon } from '../../components/claude-icon';
import { DEPARTMENTS, GROUPS, MEMBERS, STRINGS } from '../../data/claude-demo-data';
import type { Lang, Role } from './types';

interface AssignMemberDialogProps {
  role: Role;
  lang: Lang;
  t: typeof STRINGS.zh;
  onClose: () => void;
}

export function AssignMemberDialog({ role, lang, t, onClose }: AssignMemberDialogProps) {
  const [tab, setTab] = useState<'members' | 'depts' | 'groups'>('members');
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const toggle = (id: string) => {
    const s = new Set(selected);
    s.has(id) ? s.delete(id) : s.add(id);
    setSelected(s);
  };

  return createPortal(
    <>
      <div
        className="fdrawer__mask"
        onClick={onClose}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose();
        }}
        role="presentation"
      />
      <aside className="fdrawer" style={{ width: 480 }}>
        <header className="fdrawer__header">
          <div>
            <h3>{t.assign_member}</h3>
            <div style={{ fontSize: 12, color: 'var(--fg-muted)', marginTop: 2 }}>
              {lang === 'zh'
                ? `将 "${role.name_zh}" 角色分配给:`
                : `Grant "${role.name_en}" role to:`}
            </div>
          </div>
          <button
            type="button"
            className="btn btn--ghost btn--icon btn--sm"
            onClick={onClose}
          >
            <Icon name="x" size={14} />
          </button>
        </header>
        <div style={{ padding: '10px 20px 0', borderBottom: '1px solid var(--border)' }}>
          <div className="tabs" style={{ marginBottom: 0 }}>
            {[
              { id: 'members' as const, zh: '成员', en: 'Members', icon: 'user_plus' },
              { id: 'depts' as const, zh: '部门', en: 'Departments', icon: 'org' },
              { id: 'groups' as const, zh: '用户组', en: 'Groups', icon: 'users' },
            ].map((tb) => (
              <button
                key={tb.id}
                type="button"
                className={'tabs__btn' + (tab === tb.id ? ' tabs__btn--active' : '')}
                onClick={() => setTab(tb.id)}
              >
                <Icon name={tb.icon as never} size={12} /> {lang === 'zh' ? tb.zh : tb.en}
              </button>
            ))}
          </div>
        </div>
        <div className="fdrawer__body">
          <div className="input-wrap" style={{ marginBottom: 12 }}>
            <Icon name="search" />
            <input
              className="input input--with-icon"
              placeholder={lang === 'zh' ? '搜索…' : 'Search…'}
            />
          </div>
          {tab === 'members' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {MEMBERS.map((m) => (
                <label key={m.id} className="pick-row" onClick={() => toggle('m-' + m.id)}>
                  <div
                    className={
                      'checkbox' + (selected.has('m-' + m.id) ? ' checkbox--checked' : '')
                    }
                  >
                    {selected.has('m-' + m.id) && <Icon name="check" size={11} />}
                  </div>
                  <div className="avatar avatar--sm" style={{ background: m.color }}>
                    {m.initials}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 500, fontSize: 13 }}>
                      {lang === 'zh' ? m.name_zh : m.name_en}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>
                      {lang === 'zh' ? m.dept_zh : m.dept_en} · {m.email}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          )}
          {tab === 'depts' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {DEPARTMENTS.map((d) => (
                <label key={d.id} className="pick-row" onClick={() => toggle('d-' + d.id)}>
                  <div
                    className={
                      'checkbox' + (selected.has('d-' + d.id) ? ' checkbox--checked' : '')
                    }
                  >
                    {selected.has('d-' + d.id) && <Icon name="check" size={11} />}
                  </div>
                  <Icon name="org" size={14} style={{ color: 'var(--brand)' }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500, fontSize: 13 }}>
                      {lang === 'zh' ? d.name_zh : d.name_en}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>
                      {d.count} {lang === 'zh' ? '人' : 'members'}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          )}
          {tab === 'groups' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {GROUPS.map((g) => (
                <label key={g.id} className="pick-row" onClick={() => toggle('g-' + g.id)}>
                  <div
                    className={
                      'checkbox' + (selected.has('g-' + g.id) ? ' checkbox--checked' : '')
                    }
                  >
                    {selected.has('g-' + g.id) && <Icon name="check" size={11} />}
                  </div>
                  <Icon name="users" size={14} style={{ color: 'var(--brand)' }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500, fontSize: 13 }}>
                      {lang === 'zh' ? g.name_zh : g.name_en}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>
                      {g.count} {lang === 'zh' ? '成员' : 'members'}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          )}
        </div>
        <footer className="fdrawer__footer">
          <div style={{ flex: 1, fontSize: 12, color: 'var(--fg-muted)' }}>
            {lang === 'zh' ? `已选 ${selected.size} 项` : `${selected.size} selected`}
          </div>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            {lang === 'zh' ? '取消' : 'Cancel'}
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={onClose}
            disabled={selected.size === 0}
          >
            {lang === 'zh' ? '确认分配' : 'Assign'}
          </button>
        </footer>
      </aside>
    </>,
    document.body,
  );
}
