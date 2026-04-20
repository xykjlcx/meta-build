// RoleList —— 从 prototype roles.jsx 102~214 行 1:1 移植
// className / inline style 严格保留

import { useState } from 'react';
import { ClaudeIcon as Icon } from '../../components/claude-icon';
import { STRINGS } from '../../data/claude-demo-data';
import { countGranted, countTotalActions, membersForRole } from './helpers';
import type { Lang, PermModule, Role, RoleGrants } from './types';

interface RoleListProps {
  roles: Role[];
  catalog: PermModule[];
  grants: Record<number, RoleGrants>;
  lang: Lang;
  t: typeof STRINGS.zh;
  onOpen: (id: number) => void;
  onCreate: () => void;
  onEdit: (id: number) => void;
}

export function RoleList({ roles, catalog, grants, lang, t, onOpen, onCreate, onEdit }: RoleListProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'builtin' | 'custom'>('all');

  const filtered = roles.filter((r) => {
    if (typeFilter === 'builtin' && !r.builtin) return false;
    if (typeFilter === 'custom' && r.builtin) return false;
    if (!query) return true;
    const q = query.toLowerCase();
    return (r.name_zh + r.name_en).toLowerCase().includes(q);
  });

  const totalAssigned = roles.reduce((s, r) => s + r.assigned, 0);
  const totalPerms = countTotalActions(catalog);

  return (
    <div className="page page-enter">
      <div className="page__crumbs">
        <span>{t.org_structure}</span>
        <Icon name="chevron_right" size={12} />
        <span>{t.roles}</span>
      </div>
      <div className="page__header">
        <div>
          <h1 className="page__title">{t.page_roles}</h1>
          <p className="page__desc">{t.page_roles_desc}</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn--secondary" type="button">
            <Icon name="download" size={13} /> {lang === 'zh' ? '导出' : 'Export'}
          </button>
          <button className="btn btn--primary" type="button" onClick={onCreate}>
            <Icon name="plus" size={13} /> {t.create_role}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-4" style={{ marginBottom: 16 }}>
        <div className="stat">
          <div className="stat__label">
            <Icon name="shield" size={13} /> {lang === 'zh' ? '角色总数' : 'Total roles'}
          </div>
          <div className="stat__value" style={{ fontSize: 24 }}>
            {roles.length}
          </div>
        </div>
        <div className="stat">
          <div className="stat__label">
            <Icon name="lock" size={13} /> {lang === 'zh' ? '系统预置' : 'Built-in'}
          </div>
          <div className="stat__value" style={{ fontSize: 24 }}>
            {roles.filter((r) => r.builtin).length}
          </div>
        </div>
        <div className="stat">
          <div className="stat__label">
            <Icon name="users" size={13} /> {lang === 'zh' ? '已分配成员' : 'Assigned'}
          </div>
          <div className="stat__value" style={{ fontSize: 24 }}>
            {totalAssigned}
          </div>
        </div>
        <div className="stat">
          <div className="stat__label">
            <Icon name="key" size={13} /> {lang === 'zh' ? '权限总点' : 'Permission points'}
          </div>
          <div className="stat__value" style={{ fontSize: 24 }}>
            {totalPerms}
          </div>
        </div>
      </div>

      {/* Filter row */}
      <div className="tabs">
        {[
          { id: 'all' as const, zh: '全部', en: 'All', count: roles.length },
          { id: 'builtin' as const, zh: '系统预置', en: 'Built-in', count: roles.filter((r) => r.builtin).length },
          { id: 'custom' as const, zh: '自定义', en: 'Custom', count: roles.filter((r) => !r.builtin).length },
        ].map((tb) => (
          <button
            key={tb.id}
            type="button"
            className={'tabs__btn' + (typeFilter === tb.id ? ' tabs__btn--active' : '')}
            onClick={() => setTypeFilter(tb.id)}
          >
            {lang === 'zh' ? tb.zh : tb.en}
            <span
              style={{
                marginLeft: 6,
                fontSize: 11,
                padding: '1px 6px',
                borderRadius: 10,
                background: typeFilter === tb.id ? 'var(--brand-bg)' : 'var(--bg-sunken)',
                color: typeFilter === tb.id ? 'var(--brand)' : 'var(--fg-subtle)',
              }}
            >
              {tb.count}
            </span>
          </button>
        ))}
        <div style={{ flex: 1 }} />
        <div className="input-wrap">
          <Icon name="search" />
          <input
            className="input input--with-icon input--sm"
            style={{ width: 220 }}
            placeholder={lang === 'zh' ? '搜索角色…' : 'Search roles…'}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Grid of role cards */}
      <div className="grid grid-3">
        {filtered.map((r) => {
          const granted = countGranted(grants[r.id] || {}, catalog);
          const pct = totalPerms === 0 ? 0 : Math.round((granted / totalPerms) * 100);
          return (
            <div
              key={r.id}
              className="card role-card"
              onClick={() => onOpen(r.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpen(r.id);
                }
              }}
              role="button"
              tabIndex={0}
              style={{ cursor: 'pointer' }}
            >
              <div className="role-card__head">
                <div
                  className="role-card__icon"
                  style={{ background: `var(--${r.tone}-bg)`, color: `var(--${r.tone})` }}
                >
                  <Icon name={r.builtin ? 'shield' : 'key'} size={18} />
                </div>
                <span className={`badge ${r.builtin ? 'badge--info' : 'badge--brand'}`}>
                  {r.builtin ? t.built_in : t.custom}
                </span>
              </div>
              <div className="role-card__name">{lang === 'zh' ? r.name_zh : r.name_en}</div>
              <div className="role-card__meta">
                {lang === 'zh'
                  ? `${granted} 个权限 · ${r.assigned} 人`
                  : `${granted} permissions · ${r.assigned} assigned`}
              </div>
              <div className="role-card__bar">
                <div
                  className="role-card__bar-fill"
                  style={{ width: `${pct}%`, background: `var(--${r.tone})` }}
                />
              </div>
              <div className="role-card__footer">
                <div className="avatar-group">
                  {membersForRole(r.id)
                    .slice(0, 4)
                    .map((m) => (
                      <div key={m.id} className="avatar avatar--sm" style={{ background: m.color }}>
                        {m.initials}
                      </div>
                    ))}
                  {r.assigned > 4 && (
                    <div
                      className="avatar avatar--sm"
                      style={{ background: 'var(--bg-sunken)', color: 'var(--fg-muted)' }}
                    >
                      +{r.assigned - 4}
                    </div>
                  )}
                </div>
                <div
                  style={{ display: 'flex', gap: 4 }}
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                  role="presentation"
                >
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm btn--icon"
                    onClick={() => onEdit(r.id)}
                    title={t.edit_role}
                  >
                    <Icon name="edit" size={12} />
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm btn--icon"
                    onClick={() => onOpen(r.id)}
                    title={t.role_detail}
                  >
                    <Icon name="eye" size={12} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
