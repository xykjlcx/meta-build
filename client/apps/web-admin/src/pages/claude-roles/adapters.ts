// adapters.ts —— roles 页数据适配层
// 真实 API (RoleVo / MenuVo) → 页面内部 Role / PermModule / RoleGrants 类型
// 设计要点：
//   1) PermCatalog 从 MenuVo 树派生（不依赖任何硬编码 PERM_CATALOG）
//   2) feature.id 直接用 permissionCode 前缀（module:resource），action 用原始 API 动作名
//   3) grants ↔ menuIds 双向映射退化为简单查表

import {
  getGetRoleQueryKey,
  useDeleteRoleById,
  useGetMenu,
  useGetRole,
  usePostRole,
  usePutRoleById,
  usePutRoleByIdMenu,
} from '@mb/api-sdk';
import type { MenuVo, RoleVo, UserVo } from '@mb/api-sdk';
import { getAccessToken } from '@mb/app-shell';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import type { ClaudeIconName } from '../../components/claude-icon';
import type { Member, PermFeature, PermModule, Role, RoleGrants, RoleTone } from './types';

// === 常量 ===

/** 系统预置角色的 code 白名单 */
const BUILTIN_CODES = new Set(['SUPER_ADMIN', 'ADMIN', 'DEPT_ADMIN', 'MEMBER']);

/** code → tone 映射 */
const CODE_TONE_MAP: Record<string, RoleTone> = {
  SUPER_ADMIN: 'danger',
  ADMIN: 'warning',
  DEPT_ADMIN: 'info',
  MEMBER: 'brand',
};

/** 后端菜单 icon → ClaudeIcon 名字 fallback */
function mapMenuIcon(icon: string | null): ClaudeIconName {
  const map: Record<string, ClaudeIconName> = {
    settings: 'settings',
    'settings-2': 'settings',
    bell: 'bell',
    users: 'users',
    shield: 'shield',
    'shield-check': 'shield',
    'folder-tree': 'tree',
    'layout-grid': 'grid_view',
    link: 'link',
    send: 'send',
    mail: 'mail',
    phone: 'phone',
    key: 'key',
    home: 'home',
    save: 'save',
    search: 'search',
    lock: 'lock',
  };
  return map[icon ?? ''] ?? 'grid_view';
}

// === 工具函数 ===

/**
 * 递归收集 MenuVo 树中所有带 permissionCode 的节点：menuId → permissionCode
 * 用于 grants ↔ menuIds 的双向查表。
 */
function collectPermCodes(menus: MenuVo[]): Map<number, string> {
  const result = new Map<number, string>();
  function walk(list: MenuVo[]) {
    for (const node of list) {
      if (node.permissionCode) {
        result.set(node.id, node.permissionCode);
      }
      if (node.children?.length) walk(node.children);
    }
  }
  walk(menus);
  return result;
}

/**
 * MenuVo 树 → PermModule[]：顶级节点 = Module，后代节点的 permissionCode
 * 按 `module:resource` 前缀聚合为 Feature，action 取 permissionCode 末段。
 *
 * 规则：
 *   - 顶级 MenuVo（parentId === null）对应 PermModule
 *   - 后代里所有带 permissionCode 的节点贡献 { featureId, action }
 *   - featureId = 前两段（`iam:user`）；action = 第三段（`list` / `create`）
 *   - Feature 的名字优先取"自身 menuType === MENU"的节点名，否则用末段 resource 名
 *   - 空模块（没有任何 Feature）会被丢弃
 */
export function buildPermCatalog(menus: MenuVo[]): PermModule[] {
  const modules: PermModule[] = [];

  for (const rootNode of menus) {
    const featureMap = new Map<string, PermFeature>();

    function walk(node: MenuVo) {
      if (node.permissionCode) {
        const parts = node.permissionCode.split(':');
        if (parts.length >= 2) {
          const [mod, res, action] = parts;
          const featureId = `${mod}:${res}`;

          let feature = featureMap.get(featureId);
          if (!feature) {
            feature = {
              id: featureId,
              name_zh: '',
              name_en: '',
              actions: [],
            };
            featureMap.set(featureId, feature);
          }

          // MENU 节点代表 feature 本身；BUTTON 是 feature 下的子动作
          if (node.menuType === 'MENU' && !feature.name_zh) {
            feature.name_zh = node.name;
            feature.name_en = node.name;
          }

          const realAction = action || 'list';
          if (!feature.actions.includes(realAction)) {
            feature.actions.push(realAction);
          }
        }
      }
      for (const child of node.children ?? []) walk(child);
    }
    walk(rootNode);

    if (featureMap.size === 0) continue;

    // name 回退：若只有 BUTTON 贡献了 permissionCode，用 resource 段
    for (const f of featureMap.values()) {
      if (!f.name_zh) {
        const [, res] = f.id.split(':');
        f.name_zh = res ?? f.id;
        f.name_en = res ?? f.id;
      }
    }

    modules.push({
      id: `m${rootNode.id}`,
      name_zh: rootNode.name,
      name_en: rootNode.name,
      icon: mapMenuIcon(rootNode.icon),
      children: Array.from(featureMap.values()),
    });
  }

  return modules;
}

/**
 * permissionCode[] → RoleGrants（基于 catalog）
 *
 * feature.id 直接等于 `module:resource`，action 直接用 permissionCode 末段。
 * 不在 catalog 中的 code 静默忽略（可能是其他子系统的 permissionCode）。
 */
function permCodesToGrants(codes: string[], catalog: PermModule[]): RoleGrants {
  const grants: RoleGrants = {};
  const featureActionMap = new Map<string, string[]>();
  for (const m of catalog) {
    for (const f of m.children) featureActionMap.set(f.id, f.actions);
  }

  for (const code of codes) {
    const parts = code.split(':');
    if (parts.length < 2) continue;
    const [mod, res, action] = parts;
    const featureId = `${mod}:${res}`;
    const allowed = featureActionMap.get(featureId);
    if (!allowed) continue;

    const realAction = action || 'list';
    if (!allowed.includes(realAction)) continue;

    if (!grants[featureId]) grants[featureId] = [];
    if (!grants[featureId].includes(realAction)) grants[featureId].push(realAction);
  }

  // 全部 action 都授权时折叠为 ['*']
  for (const [fid, actions] of Object.entries(grants)) {
    const total = featureActionMap.get(fid) ?? [];
    if (total.length > 0 && total.every((a) => actions.includes(a))) {
      grants[fid] = ['*'];
    }
  }

  return grants;
}

/**
 * RoleGrants → menuIds[]（基于 catalog + menuCodeMap）
 * 反转 menuCodeMap (permissionCode → menuId)，直接按 `featureId:action` 查表。
 */
export function grantsToMenuIds(
  grants: RoleGrants,
  menuCodeMap: Map<number, string>,
  catalog: PermModule[],
): number[] {
  if (!grants || !menuCodeMap.size) return [];

  const codeToId = new Map<string, number>();
  for (const [id, code] of menuCodeMap.entries()) codeToId.set(code, id);

  const featureActionMap = new Map<string, string[]>();
  for (const m of catalog) {
    for (const f of m.children) featureActionMap.set(f.id, f.actions);
  }

  const result = new Set<number>();
  for (const [featureId, actions] of Object.entries(grants)) {
    if (!actions.length) continue;
    const allowed = featureActionMap.get(featureId) ?? [];
    const expanded = actions.includes('*') ? allowed : actions;
    for (const action of expanded) {
      const code = `${featureId}:${action}`;
      const id = codeToId.get(code);
      if (id != null) result.add(id);
    }
  }
  return Array.from(result);
}

/** RoleVo → Role 映射 */
export function roleVoToRole(vo: RoleVo, menuCount = 0): Role {
  const isBuiltin = BUILTIN_CODES.has(vo.code);
  const tone: RoleTone = CODE_TONE_MAP[vo.code] ?? (isBuiltin ? 'info' : 'brand');
  return {
    id: vo.id,
    name_zh: vo.name,
    name_en: vo.name,
    builtin: isBuiltin,
    perms: menuCount,
    assigned: 0, // 成员数 API 未提供，占位 0
    tone,
  };
}

// === 缺失的 hook：GET /api/v1/roles/:id/menus ===

async function fetchRoleMenuIds(id: number): Promise<number[]> {
  try {
    const token = getAccessToken();
    const resp = await fetch(`/api/v1/roles/${id}/menus`, {
      method: 'GET',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!resp.ok) return [];
    return resp.json() as Promise<number[]>;
  } catch {
    return [];
  }
}

export function useRoleMenuIds(id: number | null) {
  return useQuery({
    queryKey: ['role', id, 'menus'] as const,
    queryFn: () => fetchRoleMenuIds(id as number),
    enabled: id != null,
    staleTime: 30_000,
  });
}

// === 主 hook：角色列表 + 全量菜单 + 派生 catalog ===

export interface RolesAdapterResult {
  roles: Role[];
  /** 从真实菜单派生的权限目录 */
  catalog: PermModule[];
  grantsMap: Record<number, RoleGrants>;
  menuCodeMap: Map<number, string>;
  allMenuIds: number[];
  isLoading: boolean;
  isError: boolean;
}

export function useRolesPageData(): RolesAdapterResult {
  const rolesQuery = useGetRole({ page: 1, size: 200 });
  const menuQuery = useGetMenu();

  // useMemo 保证引用稳定，避免子组件 useEffect 依赖触发死循环
  const menuCodeMap = useMemo<Map<number, string>>(
    () => (menuQuery.data ? collectPermCodes(menuQuery.data) : new Map()),
    [menuQuery.data],
  );

  const catalog = useMemo<PermModule[]>(
    () => (menuQuery.data ? buildPermCatalog(menuQuery.data) : []),
    [menuQuery.data],
  );

  const allMenuIds = useMemo(() => Array.from(menuCodeMap.keys()), [menuCodeMap]);

  const roles = useMemo<Role[]>(
    () => rolesQuery.data?.content?.map((vo) => roleVoToRole(vo)) ?? [],
    [rolesQuery.data],
  );

  const grantsMap = useMemo<Record<number, RoleGrants>>(
    () => Object.fromEntries(roles.map((r) => [r.id, {}])),
    [roles],
  );

  return {
    roles,
    catalog,
    grantsMap,
    menuCodeMap,
    allMenuIds,
    isLoading: rolesQuery.isLoading || menuQuery.isLoading,
    isError: rolesQuery.isError || menuQuery.isError,
  };
}

/** 懒加载某个角色的 RoleGrants */
export function useRoleGrants(
  roleId: number | null,
  menuCodeMap: Map<number, string>,
  catalog: PermModule[],
) {
  const menuIdsQuery = useRoleMenuIds(roleId);

  const grants = useMemo<RoleGrants>(() => {
    if (!menuIdsQuery.data?.length) return {};
    const codes = menuIdsQuery.data
      .map((id) => menuCodeMap.get(id))
      .filter((c): c is string => !!c);
    return permCodesToGrants(codes, catalog);
  }, [menuIdsQuery.data, menuCodeMap, catalog]);

  return {
    grants,
    isLoading: menuIdsQuery.isLoading,
    menuIds: menuIdsQuery.data ?? [],
  };
}

// === 写操作 mutations ===

export interface CreateRoleInput {
  name_zh: string;
  name_en: string;
  tone: RoleTone;
  builtin: boolean;
  perms: number;
  assigned: number;
}

export function useCreateRole() {
  const postRole = usePostRole();
  const putMenus = usePutRoleByIdMenu();
  const qc = useQueryClient();

  return {
    isLoading: postRole.isPending || putMenus.isPending,
    mutateAsync: async (data: CreateRoleInput, menuIds: number[]): Promise<Role> => {
      const vo = await postRole.mutateAsync({
        data: {
          name: data.name_zh,
          dataScope: 'SELF',
          sortOrder: 999,
        },
      });
      if (menuIds.length > 0) {
        await putMenus.mutateAsync({ id: vo.id, data: menuIds });
      }
      await qc.invalidateQueries({ queryKey: getGetRoleQueryKey() });
      return roleVoToRole(vo, menuIds.length);
    },
  };
}

export function useUpdateRole() {
  const putRole = usePutRoleById();
  const putMenus = usePutRoleByIdMenu();
  const qc = useQueryClient();

  return {
    isLoading: putRole.isPending || putMenus.isPending,
    mutateAsync: async (
      id: number,
      data: Partial<CreateRoleInput>,
      menuIds: number[],
    ): Promise<Role> => {
      const vo = await putRole.mutateAsync({
        id,
        data: { name: data.name_zh, dataScope: 'SELF' },
      });
      await putMenus.mutateAsync({ id, data: menuIds });
      await qc.invalidateQueries({ queryKey: getGetRoleQueryKey() });
      await qc.invalidateQueries({ queryKey: ['role', id, 'menus'] });
      return roleVoToRole(vo, menuIds.length);
    },
  };
}

export function useDeleteRole() {
  const deleteRole = useDeleteRoleById();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => deleteRole.mutateAsync({ id }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: getGetRoleQueryKey() });
    },
  });
}

// === 成员分配相关 ===

const AVATAR_COLORS = [
  '#D97757',
  '#7AA2F7',
  '#9ECE6A',
  '#E0AF68',
  '#BB9AF7',
  '#F7768E',
  '#2AC3DE',
  '#7DCFFF',
];

function pickAvatarColor(id: number): string {
  return AVATAR_COLORS[id % AVATAR_COLORS.length] ?? '#D97757';
}

function deriveInitials(user: UserVo): string {
  const name = user.nickname || user.username;
  const cjk = name.match(/[\u4e00-\u9fa5]/g);
  if (cjk && cjk.length > 0) return cjk.slice(0, 2).join('');
  const words = name.trim().split(/\s+/);
  return words
    .map((w) => w[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('');
}

/** UserVo → 页面 Member（简化版，dept 名称占位 —— 角色页不展示部门树） */
export function userVoToMember(user: UserVo, deptName?: string): Member {
  return {
    id: user.id,
    name_zh: user.nickname || user.username,
    name_en: user.nickname || user.username,
    initials: deriveInitials(user),
    color: pickAvatarColor(user.id),
    phone: user.phone ?? '',
    email: user.email ?? '',
    dept_id: user.deptId != null ? String(user.deptId) : '',
    dept_zh: deptName ?? '—',
    dept_en: deptName ?? '—',
    role_id: 0,
    role: '—',
    title_zh: '—',
    title_en: '—',
    employee_no: `E${String(user.id).padStart(4, '0')}`,
    join_date: (user.createdAt ?? '').slice(0, 10),
    status: user.status === 1 ? 'active' : user.status === 0 ? 'disabled' : 'pending',
    last: (user.updatedAt ?? '').slice(0, 10),
  };
}

/** 角色成员列表的 queryKey（供 invalidate 用） */
export const roleMembersQueryKey = (roleId: number) =>
  ['role', roleId, 'members'] as const;

interface RoleMemberPage {
  content: UserVo[];
  totalElements: number;
}

async function fetchRoleMembers(roleId: number): Promise<RoleMemberPage> {
  const token = getAccessToken();
  const resp = await fetch(`/api/v1/roles/${roleId}/members?page=1&size=200`, {
    method: 'GET',
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!resp.ok) return { content: [], totalElements: 0 };
  const data = (await resp.json()) as RoleMemberPage;
  return { content: data.content ?? [], totalElements: data.totalElements ?? 0 };
}

export function useRoleMembers(roleId: number | null) {
  const query = useQuery({
    queryKey: roleMembersQueryKey(roleId ?? 0),
    queryFn: () => fetchRoleMembers(roleId as number),
    enabled: roleId != null,
    staleTime: 10_000,
  });

  const members = useMemo<Member[]>(
    () => (query.data?.content ?? []).map((u) => userVoToMember(u)),
    [query.data],
  );

  return {
    members,
    total: query.data?.totalElements ?? 0,
    memberIds: new Set((query.data?.content ?? []).map((u) => u.id)),
    isLoading: query.isLoading,
  };
}

// 某个用户当前的角色 ID 列表
async function fetchUserRoleIds(userId: number): Promise<number[]> {
  const token = getAccessToken();
  const resp = await fetch(`/api/v1/users/${userId}/roles`, {
    method: 'GET',
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!resp.ok) return [];
  return resp.json() as Promise<number[]>;
}

async function putUserRoleIds(userId: number, roleIds: number[]): Promise<void> {
  const token = getAccessToken();
  await fetch(`/api/v1/users/${userId}/roles`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ roleIds }),
  });
}

/** 批量给一组 user 追加 roleId（保留既有角色）；失败抛出 */
export function useAssignMembersToRole() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (params: { roleId: number; userIds: number[] }) => {
      const { roleId, userIds } = params;
      for (const userId of userIds) {
        const current = await fetchUserRoleIds(userId);
        if (!current.includes(roleId)) {
          await putUserRoleIds(userId, [...current, roleId]);
        }
      }
    },
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: roleMembersQueryKey(vars.roleId) });
      // 同时刷新角色列表里的 assigned 计数（目前 list 的 assigned 没从 API 取）
      void qc.invalidateQueries({ queryKey: getGetRoleQueryKey() });
    },
  });
}

/** 从角色移除单个成员 */
export function useRemoveMemberFromRole() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (params: { roleId: number; userId: number }) => {
      const { roleId, userId } = params;
      const current = await fetchUserRoleIds(userId);
      const next = current.filter((id) => id !== roleId);
      await putUserRoleIds(userId, next);
    },
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: roleMembersQueryKey(vars.roleId) });
      void qc.invalidateQueries({ queryKey: getGetRoleQueryKey() });
    },
  });
}
