// RolesModule —— 从 prototype roles.jsx 42~97 行 1:1 移植
// view state 内部 useState 管理(list / detail / edit / create),不引入 router 子路由

import { useState } from 'react';
import { ROLES, ROLE_GRANTS, STRINGS } from '../../data/claude-demo-data';
import { countGranted } from './helpers';
import { RoleDetail } from './role-detail';
import { RoleList } from './roles-list';
import { RoleWizard } from './role-wizard';
import type { Role, RoleGrants, RoleView } from './types';

export function RolesModule() {
  // 硬编码中文语境,t 直接取 STRINGS.zh
  const t = STRINGS.zh;
  const lang = 'zh' as const;

  const [view, setView] = useState<RoleView>('list');
  const [currentId, setCurrentId] = useState<number | null>(null);
  const [roles, setRoles] = useState<Role[]>(ROLES.map((r) => ({ ...r }) as Role));
  const [grants, setGrants] = useState<Record<number, RoleGrants>>(() => ({ ...ROLE_GRANTS }));

  const byId = (id: number): Role | undefined => roles.find((r) => r.id === id);

  if (view === 'detail' && currentId != null) {
    const role = byId(currentId);
    if (!role) {
      setView('list');
      return null;
    }
    return (
      <RoleDetail
        role={role}
        grants={grants[currentId] || {}}
        lang={lang}
        t={t}
        onBack={() => setView('list')}
        onEdit={() => setView('edit')}
        onDelete={() => {
          const r = byId(currentId);
          if (!r) return;
          if (r.builtin) {
            alert(t.role_not_deletable);
            return;
          }
          if (!confirm(lang === 'zh' ? '确定删除这个角色?' : 'Delete this role?')) return;
          setRoles(roles.filter((x) => x.id !== currentId));
          setView('list');
        }}
        onDuplicate={() => {
          const r = byId(currentId);
          if (!r) return;
          const id = Math.max(...roles.map((x) => x.id)) + 1;
          const copy: Role = {
            ...r,
            id,
            name_zh: r.name_zh + ' 副本',
            name_en: r.name_en + ' (copy)',
            builtin: false,
          };
          setRoles([...roles, copy]);
          setGrants({ ...grants, [id]: { ...(grants[currentId] || {}) } });
          setCurrentId(id);
          setView('edit');
        }}
      />
    );
  }

  if (view === 'edit' || view === 'create') {
    const role = view === 'edit' && currentId != null ? byId(currentId) || null : null;
    return (
      <RoleWizard
        role={role}
        grants={view === 'edit' && currentId != null ? grants[currentId] || {} : {}}
        allRoles={roles}
        allGrants={grants}
        lang={lang}
        t={t}
        onCancel={() => setView(view === 'edit' ? 'detail' : 'list')}
        onSave={(data, newGrants) => {
          if (view === 'edit' && currentId != null) {
            setRoles(roles.map((x) => (x.id === currentId ? { ...x, ...data } : x)));
            setGrants({ ...grants, [currentId]: newGrants });
            setView('detail');
          } else {
            const id = Math.max(...roles.map((x) => x.id)) + 1;
            setRoles([...roles, { ...data, id, assigned: 0, perms: countGranted(newGrants) }]);
            setGrants({ ...grants, [id]: newGrants });
            setCurrentId(id);
            setView('detail');
          }
        }}
      />
    );
  }

  return (
    <RoleList
      roles={roles}
      grants={grants}
      lang={lang}
      t={t}
      onOpen={(id) => {
        setCurrentId(id);
        setView('detail');
      }}
      onCreate={() => setView('create')}
      onEdit={(id) => {
        setCurrentId(id);
        setView('edit');
      }}
    />
  );
}
