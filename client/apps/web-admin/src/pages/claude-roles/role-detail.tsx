// RoleDetail —— 从 prototype roles.jsx 219~288 行 1:1 移植

import { useState } from 'react';
import { ClaudeIcon as Icon } from '../../components/claude-icon';
import type { STRINGS } from '../../data/claude-demo-data';
import { countGranted, countTotalActions, membersForRole } from './helpers';
import { RoleAudit } from './role-audit';
import { RoleMembers } from './role-members';
import { RoleOverview } from './role-overview';
import { PermissionMatrix } from './role-perm-matrix';
import type { DetailTab, Lang, PermModule, Role, RoleGrants } from './types';

interface RoleDetailProps {
  role: Role;
  catalog: PermModule[];
  grants: RoleGrants;
  lang: Lang;
  t: typeof STRINGS.zh;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
}

export function RoleDetail({
  role,
  catalog,
  grants,
  lang,
  t,
  onBack,
  onEdit,
  onDelete,
  onDuplicate,
}: RoleDetailProps) {
  const [tab, setTab] = useState<DetailTab>('overview');
  const granted = countGranted(grants, catalog);
  const totalPerms = countTotalActions(catalog);
  const members = membersForRole(role.id);

  const tabs: { id: DetailTab; label: string; icon: 'home' | 'key' | 'users' | 'activity' }[] = [
    { id: 'overview', label: t.role_overview, icon: 'home' },
    { id: 'perms', label: t.role_permissions, icon: 'key' },
    { id: 'members', label: `${t.role_members} (${role.assigned})`, icon: 'users' },
    { id: 'activity', label: t.role_activity, icon: 'activity' },
  ];

  return (
    <div className="page page-enter">
      <div className="page__crumbs">
        <button type="button" onClick={onBack} className="crumb-link">
          {t.roles}
        </button>
        <Icon name="chevron_right" size={12} />
        <span>{lang === 'zh' ? role.name_zh : role.name_en}</span>
      </div>

      {/* Hero */}
      <div className="role-hero">
        <div
          className="role-hero__icon"
          style={{ background: `var(--${role.tone}-bg)`, color: `var(--${role.tone})` }}
        >
          <Icon name={role.builtin ? 'shield' : 'key'} size={28} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <h1 className="page__title" style={{ margin: 0 }}>
              {lang === 'zh' ? role.name_zh : role.name_en}
            </h1>
            <span className={`badge ${role.builtin ? 'badge--info' : 'badge--brand'}`}>
              {role.builtin ? t.built_in : t.custom}
            </span>
            <span className="badge badge--success">
              <Icon name="check" size={10} /> {lang === 'zh' ? '已启用' : 'Active'}
            </span>
          </div>
          <p className="page__desc" style={{ marginTop: 6 }}>
            {lang === 'zh'
              ? role.builtin
                ? '系统预置角色,可分配成员但不可删除'
                : '自定义角色,可编辑权限、成员与元数据'
              : role.builtin
                ? 'Built-in role: can assign members, cannot be deleted'
                : 'Custom role: editable permissions and metadata'}
          </p>
          <div className="role-hero__stats">
            <div>
              <strong>{granted}</strong>
              <span>
                / {totalPerms} {lang === 'zh' ? '权限' : 'perms'}
              </span>
            </div>
            <div>
              <strong>{role.assigned}</strong>
              <span>{lang === 'zh' ? '成员' : 'members'}</span>
            </div>
            <div>
              <strong>2026-04-{10 + role.id}</strong>
              <span>{lang === 'zh' ? '最近更新' : 'updated'}</span>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn--secondary" onClick={onDuplicate}>
            <Icon name="copy" size={13} /> {t.duplicate_role}
          </button>
          {!role.builtin && (
            <button
              type="button"
              className="btn btn--secondary"
              onClick={onDelete}
              style={{ color: 'var(--danger)' }}
            >
              <Icon name="trash" size={13} /> {t.delete_role}
            </button>
          )}
          <button type="button" className="btn btn--primary" onClick={onEdit}>
            <Icon name="edit" size={13} /> {t.edit_role}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {tabs.map((tb) => (
          <button
            key={tb.id}
            type="button"
            className={'tabs__btn' + (tab === tb.id ? ' tabs__btn--active' : '')}
            onClick={() => setTab(tb.id)}
          >
            <Icon name={tb.icon} size={13} /> {tb.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <RoleOverview
          role={role}
          catalog={catalog}
          grants={grants}
          lang={lang}
          t={t}
          members={members}
          onEdit={onEdit}
        />
      )}
      {tab === 'perms' && (
        <PermissionMatrix catalog={catalog} grants={grants} lang={lang} t={t} readOnly />
      )}
      {tab === 'members' && <RoleMembers role={role} lang={lang} t={t} />}
      {tab === 'activity' && <RoleAudit role={role} lang={lang} t={t} />}
    </div>
  );
}
