// RoleMembers —— 真实 API 驱动：GET /roles/:id/members + PUT /users/:id/roles

import { useState } from 'react';
import { ClaudeIcon as Icon } from '../../components/claude-icon';
import type { STRINGS } from '../../data/claude-demo-data';
import { useRemoveMemberFromRole, useRoleMembers } from './adapters';
import { AssignMemberDialog } from './assign-member-dialog';
import type { Lang, Role } from './types';

interface RoleMembersProps {
  role: Role;
  lang: Lang;
  t: typeof STRINGS.zh;
}

export function RoleMembers({ role, lang, t }: RoleMembersProps) {
  const [query, setQuery] = useState('');
  const [showAssign, setShowAssign] = useState(false);
  const { members, isLoading } = useRoleMembers(role.id);
  const removeMut = useRemoveMemberFromRole();

  const filtered = members.filter(
    (m) => !query || (m.name_zh + m.name_en + m.email).toLowerCase().includes(query.toLowerCase()),
  );

  const handleRemove = (userId: number) => {
    if (!window.confirm(lang === 'zh' ? '确认移除该成员的角色分配?' : 'Remove role from this user?')) {
      return;
    }
    removeMut.mutate({ roleId: role.id, userId });
  };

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
            <th>{lang === 'zh' ? '工号' : 'Employee #'}</th>
            <th style={{ textAlign: 'right' }}>{lang === 'zh' ? '操作' : 'Actions'}</th>
          </tr>
        </thead>
        <tbody>
          {isLoading && (
            <tr>
              <td
                colSpan={5}
                style={{ padding: 40, textAlign: 'center', color: 'var(--fg-subtle)' }}
              >
                {lang === 'zh' ? '加载中…' : 'Loading…'}
              </td>
            </tr>
          )}
          {!isLoading &&
            filtered.map((m) => (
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
                  {m.email || '—'}
                </td>
                <td
                  style={{
                    fontSize: 12,
                    color: 'var(--fg-muted)',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  {m.employee_no}
                </td>
                <td style={{ textAlign: 'right' }}>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    style={{ color: 'var(--danger)' }}
                    onClick={() => handleRemove(m.id)}
                    disabled={removeMut.isPending}
                  >
                    <Icon name="x" size={11} /> {t.remove_member}
                  </button>
                </td>
              </tr>
            ))}
          {!isLoading && filtered.length === 0 && (
            <tr>
              <td
                colSpan={5}
                style={{ padding: 40, textAlign: 'center', color: 'var(--fg-subtle)' }}
              >
                {query
                  ? lang === 'zh'
                    ? '未找到匹配成员'
                    : 'No members match'
                  : lang === 'zh'
                    ? '尚未分配成员，点击右上角添加'
                    : 'No members assigned yet'}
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
