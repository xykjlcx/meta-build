// AssignMemberDialog —— 真实 API 驱动
//   - 成员列表来自 useGetUser
//   - "确认分配"批量调用 PUT /users/:id/roles，保留既有角色 + 追加当前角色
//   - 成功后 invalidate role-members 查询，RoleMembers 自动刷新

import { useGetUser } from '@mb/api-sdk';
import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'sonner';
import { ClaudeIcon as Icon } from '../../components/claude-icon';
import type { STRINGS } from '../../data/claude-demo-data';
import { useAssignMembersToRole, useRoleMembers, userVoToMember } from './adapters';
import type { Lang, Role } from './types';

interface AssignMemberDialogProps {
  role: Role;
  lang: Lang;
  t: typeof STRINGS.zh;
  onClose: () => void;
}

export function AssignMemberDialog({ role, lang, t, onClose }: AssignMemberDialogProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Set<number>>(new Set());

  const { data: userPage, isLoading } = useGetUser({ page: 1, size: 200 });
  // 已分配的成员，用来灰化 / 标记"已分配"（走与 RoleMembers 共享的 queryKey，关闭后列表自动刷新）
  const { memberIds: assignedIds } = useRoleMembers(role.id);

  const assignMut = useAssignMembersToRole();

  const members = useMemo(
    () => (userPage?.content ?? []).map((u) => userVoToMember(u)),
    [userPage],
  );

  const filtered = members.filter((m) => {
    if (!query) return true;
    const q = query.toLowerCase();
    return (m.name_zh + m.name_en + m.email).toLowerCase().includes(q);
  });

  const toggle = (id: number) => {
    if (assignedIds.has(id)) return; // 已分配的不可再选
    const s = new Set(selected);
    s.has(id) ? s.delete(id) : s.add(id);
    setSelected(s);
  };

  const handleConfirm = async () => {
    if (selected.size === 0) return;
    try {
      await assignMut.mutateAsync({ roleId: role.id, userIds: Array.from(selected) });
      toast.success(lang === 'zh' ? `已分配 ${selected.size} 人` : `Assigned ${selected.size} members`);
      onClose();
    } catch {
      toast.error(lang === 'zh' ? '分配失败，请重试' : 'Assign failed, please retry');
    }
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
          <button type="button" className="btn btn--ghost btn--icon btn--sm" onClick={onClose}>
            <Icon name="x" size={14} />
          </button>
        </header>
        <div className="fdrawer__body">
          <div className="input-wrap" style={{ marginBottom: 12 }}>
            <Icon name="search" />
            <input
              className="input input--with-icon"
              placeholder={lang === 'zh' ? '搜索成员姓名 / 邮箱' : 'Search name / email'}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {isLoading && (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--fg-subtle)' }}>
              {lang === 'zh' ? '加载中…' : 'Loading…'}
            </div>
          )}
          {!isLoading && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {filtered.map((m) => {
                const isAssigned = assignedIds.has(m.id);
                const isChecked = selected.has(m.id);
                return (
                  <label
                    key={m.id}
                    className="pick-row"
                    onClick={() => toggle(m.id)}
                    style={isAssigned ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
                  >
                    <div
                      className={
                        'checkbox' + ((isChecked || isAssigned) ? ' checkbox--checked' : '')
                      }
                    >
                      {(isChecked || isAssigned) && <Icon name="check" size={11} />}
                    </div>
                    <div className="avatar avatar--sm" style={{ background: m.color }}>
                      {m.initials}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 500, fontSize: 13 }}>
                        {lang === 'zh' ? m.name_zh : m.name_en}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>
                        {m.email || '—'}
                      </div>
                    </div>
                    {isAssigned && (
                      <span className="badge badge--info" style={{ fontSize: 10 }}>
                        {lang === 'zh' ? '已分配' : 'Assigned'}
                      </span>
                    )}
                  </label>
                );
              })}
              {filtered.length === 0 && (
                <div style={{ padding: 40, textAlign: 'center', color: 'var(--fg-subtle)' }}>
                  {lang === 'zh' ? '未找到匹配成员' : 'No members match'}
                </div>
              )}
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
            onClick={handleConfirm}
            disabled={selected.size === 0 || assignMut.isPending}
          >
            {assignMut.isPending
              ? lang === 'zh'
                ? '分配中…'
                : 'Assigning…'
              : lang === 'zh'
                ? '确认分配'
                : 'Assign'}
          </button>
        </footer>
      </aside>
    </>,
    document.body,
  );
}
