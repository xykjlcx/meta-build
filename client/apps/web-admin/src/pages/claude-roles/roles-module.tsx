// RolesModule —— 从 prototype roles.jsx 42~97 行 1:1 移植
// view state 内部 useState 管理(list / detail / edit / create),不引入 router 子路由
// 数据源：真实 API（useRolesPageData + useRoleGrants）

import { useState } from 'react';
import { STRINGS } from '../../data/claude-demo-data';
import {
  grantsToMenuIds,
  useCreateRole,
  useDeleteRole,
  useRoleGrants,
  useRolesPageData,
  useUpdateRole,
} from './adapters';
import { countGranted } from './helpers';
import { RoleDetail } from './role-detail';
import { RoleWizard } from './role-wizard';
import { RoleList } from './roles-list';
import type { Role, RoleGrants, RoleView } from './types';

export function RolesModule() {
  // 硬编码中文语境,t 直接取 STRINGS.zh
  const t = STRINGS.zh;
  const lang = 'zh' as const;

  const [view, setView] = useState<RoleView>('list');
  const [currentId, setCurrentId] = useState<number | null>(null);

  // === 真实 API 数据 ===
  const { roles, catalog, menuCodeMap, isLoading } = useRolesPageData();

  // 当前角色的 grants（懒加载，view 不是 list 时才真正加载）
  const activeId = view !== 'list' ? currentId : null;
  const { grants: currentGrants } = useRoleGrants(activeId, menuCodeMap, catalog);

  // mutations
  const createRole = useCreateRole();
  const updateRole = useUpdateRole();
  const deleteRole = useDeleteRole();

  // 本地 grants 覆盖（wizard 编辑时用于 draft 状态，不触发 API）
  const [draftGrants, setDraftGrants] = useState<RoleGrants | null>(null);

  // 活动 grants = wizard 草稿 OR API 拿到的 grants
  const activeGrants: RoleGrants = draftGrants ?? currentGrants;

  // grantsMap 供 list 页使用（只需要知道哪些 roleId 有 grants，list 页按需展示 perms 数量）
  // 由于 API 没有批量 GET /roles/:id/menus，这里用 perms 字段（API 返回的 menuCount）
  const grantsMap: Record<number, RoleGrants> = {};

  const byId = (id: number): Role | undefined => roles.find((r) => r.id === id);

  if (isLoading) {
    return (
      <div className="page page-enter">
        <div style={{ padding: 40, color: 'var(--fg-muted)', textAlign: 'center' }}>
          {lang === 'zh' ? '加载中…' : 'Loading…'}
        </div>
      </div>
    );
  }

  if (view === 'detail' && currentId != null) {
    const role = byId(currentId);
    if (!role) {
      setView('list');
      return null;
    }
    return (
      <RoleDetail
        role={role}
        catalog={catalog}
        grants={activeGrants}
        lang={lang}
        t={t}
        onBack={() => {
          setDraftGrants(null);
          setView('list');
        }}
        onEdit={() => setView('edit')}
        onDelete={() => {
          const r = byId(currentId);
          if (!r) return;
          if (r.builtin) {
            alert(t.role_not_deletable);
            return;
          }
          if (!confirm(lang === 'zh' ? '确定删除这个角色?' : 'Delete this role?')) return;
          deleteRole.mutate(currentId, {
            onSuccess: () => {
              setDraftGrants(null);
              setView('list');
            },
          });
        }}
        onDuplicate={() => {
          const r = byId(currentId);
          if (!r) return;
          // 复制时进入 create 视图，携带当前 grants 作为初始 draft
          setDraftGrants({ ...activeGrants });
          setCurrentId(null);
          setView('create');
        }}
      />
    );
  }

  if (view === 'edit' || view === 'create') {
    const role = view === 'edit' && currentId != null ? byId(currentId) || null : null;
    // 编辑时的初始 grants：使用 draft（复制场景）或当前 API grants
    const initGrants: RoleGrants = view === 'edit' ? activeGrants : (draftGrants ?? {});

    return (
      <RoleWizard
        role={role}
        catalog={catalog}
        grants={initGrants}
        allRoles={roles}
        allGrants={grantsMap}
        lang={lang}
        t={t}
        onCancel={() => {
          setDraftGrants(null);
          setView(view === 'edit' ? 'detail' : 'list');
        }}
        onSave={async (data, newGrants) => {
          const menuIds = grantsToMenuIds(newGrants, menuCodeMap, catalog);
          if (view === 'edit' && currentId != null) {
            try {
              await updateRole.mutateAsync(currentId, data, menuIds);
              setDraftGrants(null);
              setView('detail');
            } catch (err) {
              console.error('更新角色失败', err);
            }
          } else {
            try {
              const created = await createRole.mutateAsync(
                { ...data, perms: countGranted(newGrants, catalog), assigned: 0 },
                menuIds,
              );
              setDraftGrants(null);
              setCurrentId(created.id);
              setView('detail');
            } catch (err) {
              console.error('创建角色失败', err);
            }
          }
        }}
      />
    );
  }

  return (
    <RoleList
      roles={roles}
      catalog={catalog}
      grants={grantsMap}
      lang={lang}
      t={t}
      onOpen={(id) => {
        setDraftGrants(null);
        setCurrentId(id);
        setView('detail');
      }}
      onCreate={() => {
        setDraftGrants(null);
        setCurrentId(null);
        setView('create');
      }}
      onEdit={(id) => {
        setDraftGrants(null);
        setCurrentId(id);
        setView('edit');
      }}
    />
  );
}
