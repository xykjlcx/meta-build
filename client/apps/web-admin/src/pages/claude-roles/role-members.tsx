// RoleMembers —— 从 prototype roles.jsx 375~443 行 1:1 移植

import { useState } from 'react';
import { ClaudeIcon as Icon } from '../../components/claude-icon';
import type { STRINGS } from '../../data/claude-demo-data';
import { AssignMemberDialog } from './assign-member-dialog';
import type { Lang, Member, Role } from './types';

interface RoleMembersProps {
  role: Role;
  members: Member[];
  lang: Lang;
  t: typeof STRINGS.zh;
}

export function RoleMembers({ role, members, lang, t }: RoleMembersProps) {
  const [query, setQuery] = useState('');
  const [showAssign, setShowAssign] = useState(false);
  const filtered = members.filter(
    (m) => !query || (m.name_zh + m.name_en + m.email).toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="card" style={{ padding: 0 }}>
      <div
        style={{
          padding: '12px 20px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          gap: 8,
          alignItems: 'center',
        }}
      >
        <div className="input-wrap" style={{ flex: 1, maxWidth: 320 }}>
          <Icon name="search" />
          <input
            className="input input--with-icon"
            style={{ width: '100%' }}
            placeholder={lang === 'zh' ? '搜索成员' : 'Search members'}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div style={{ flex: 1 }} />
        <button type="button" className="btn btn--secondary">
          <Icon name="download" size={12} /> {lang === 'zh' ? '导出' : 'Export'}
        </button>
        <button type="button" className="btn btn--primary" onClick={() => setShowAssign(true)}>
          <Icon name="user_plus" size={12} /> {t.assign_member}
        </button>
      </div>
      <table className="table">
        <thead>
          <tr>
            <th>{lang === 'zh' ? '成员' : 'Member'}</th>
            <th>{lang === 'zh' ? '部门' : 'Department'}</th>
            <th>{lang === 'zh' ? '邮箱' : 'Email'}</th>
            <th>{lang === 'zh' ? '分配来源' : 'Source'}</th>
            <th>{lang === 'zh' ? '分配时间' : 'Assigned at'}</th>
            <th style={{ textAlign: 'right' }}>{lang === 'zh' ? '操作' : 'Actions'}</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((m, idx) => (
            <tr key={m.id}>
              <td>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="avatar avatar--sm" style={{ background: m.color }}>
                    {m.initials}
                  </div>
                  <span style={{ fontWeight: 500 }}>
                    {lang === 'zh' ? m.name_zh : m.name_en}
                  </span>
                </div>
              </td>
              <td style={{ fontSize: 12, color: 'var(--fg-muted)' }}>
                {lang === 'zh' ? m.dept_zh : m.dept_en}
              </td>
              <td
                style={{
                  fontSize: 12,
                  color: 'var(--fg-muted)',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                {m.email}
              </td>
              <td>
                {idx % 3 === 0 ? (
                  <span className="badge badge--info">
                    <Icon name="org" size={9} /> {lang === 'zh' ? '部门继承' : 'Department'}
                  </span>
                ) : idx % 3 === 1 ? (
                  <span className="badge badge--brand">
                    <Icon name="users" size={9} /> {lang === 'zh' ? '用户组' : 'Group'}
                  </span>
                ) : (
                  <span className="badge">
                    <Icon name="user_plus" size={9} /> {lang === 'zh' ? '直接分配' : 'Direct'}
                  </span>
                )}
              </td>
              <td style={{ fontSize: 12, color: 'var(--fg-muted)' }}>2026-03-{10 + idx}</td>
              <td style={{ textAlign: 'right' }}>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  style={{ color: 'var(--danger)' }}
                >
                  <Icon name="x" size={11} /> {t.remove_member}
                </button>
              </td>
            </tr>
          ))}
          {filtered.length === 0 && (
            <tr>
              <td
                colSpan={6}
                style={{ padding: 40, textAlign: 'center', color: 'var(--fg-subtle)' }}
              >
                {lang === 'zh' ? '未找到匹配成员' : 'No members match'}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {showAssign && (
        <AssignMemberDialog role={role} lang={lang} t={t} onClose={() => setShowAssign(false)} />
      )}
    </div>
  );
}
