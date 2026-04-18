// adapters.ts —— roles 页数据适配层
// 把真实 API (RoleVo / MenuVo) 映射到页面内部的 Role / RoleGrants 类型
// 禁止改动 JSX / CSS / MSW handlers

import {
  getGetRoleQueryKey,
  useDeleteRoleById,
  useGetMenu,
  useGetRole,
  usePostRole,
  usePutRoleById,
  usePutRoleByIdMenu,
} from '@mb/api-sdk';
import type { MenuVo, RoleVo } from '@mb/api-sdk';
import { getAccessToken } from '@mb/app-shell';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PERM_CATALOG } from '../../data/claude-demo-data';
import type { Role, RoleGrants, RoleTone } from './types';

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

// === 工具函数 ===

/**
 * 收集 MenuVo 树中所有叶子节点的 permissionCode（非空）
 * 用于把 menu ID 列表 → permissionCode Set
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
 * 把已授权的 permissionCode 列表转换为 RoleGrants（对齐 PERM_CATALOG 结构）
 *
 * permissionCode 格式：`module:resource:action`（如 `iam:user:list`）
 * PERM_CATALOG feature.id 格式：`module.resource`（如 `org.member`）
 *
 * 映射规则：
 *   iam → org, expense → expense, workbench → workbench
 *   iam:user → org.member, iam:dept → org.dept, iam:role → org.role
 *   iam:menu → org.menu, log:* → data.audit, expense:invoice → expense.invoice
 *   action: list/detail/export → view; add/create → create; update/edit → edit;
 *          delete → delete; approve → approve; assign → assign
 *
 * 不匹配的 permissionCode 忽略（API 有但 PERM_CATALOG 里没有对应项）
 */
function permCodesToGrants(codes: string[]): RoleGrants {
  const grants: RoleGrants = {};

  // 收集 PERM_CATALOG 中所有 feature.id 便于快速查找
  const featureIds = new Set<string>();
  const featureActionMap = new Map<string, string[]>();
  for (const m of PERM_CATALOG) {
    for (const f of m.children) {
      featureIds.add(f.id);
      featureActionMap.set(f.id, f.actions);
    }
  }

  // permissionCode → { featureId, action } 映射表
  const moduleMap: Record<string, string> = {
    iam: 'org',
    expense: 'expense',
    workbench: 'workbench',
    log: 'data',
    data: 'data',
    sys: 'sys',
  };
  const resourceMap: Record<string, string> = {
    // iam 模块
    user: 'member',
    dept: 'dept',
    role: 'role',
    group: 'group',
    menu: 'menu',
    // log 模块
    operationLog: 'audit',
    // expense 模块保持原名
    invoice: 'invoice',
    reim: 'reim',
    budget: 'budget',
    // workbench 模块保持原名
    task: 'task',
    doc: 'doc',
    cal: 'cal',
    // data
    audit: 'audit',
    report: 'report',
    backup: 'backup',
    // sys
    brand: 'brand',
    sso: 'sso',
    api: 'api',
    webhook: 'webhook',
  };
  const actionMap: Record<string, string> = {
    list: 'view',
    detail: 'view',
    get: 'view',
    view: 'view',
    add: 'create',
    create: 'create',
    update: 'edit',
    edit: 'edit',
    delete: 'delete',
    remove: 'delete',
    approve: 'approve',
    export: 'export',
    assign: 'assign',
    assignMenu: 'assign',
    assignRole: 'assign',
  };

  for (const code of codes) {
    const parts = code.split(':');
    if (parts.length < 2) continue;
    const [rawModule, rawResource, rawAction] = parts;
    if (!rawModule || !rawResource) continue;

    const mappedModule = moduleMap[rawModule] ?? rawModule;
    const mappedResource = resourceMap[rawResource] ?? rawResource;
    const featureId = `${mappedModule}.${mappedResource}`;

    if (!featureIds.has(featureId)) continue;

    const mappedAction = rawAction ? (actionMap[rawAction] ?? rawAction) : 'view';
    const allowedActions = featureActionMap.get(featureId) ?? [];
    if (!allowedActions.includes(mappedAction)) continue;

    if (!grants[featureId]) grants[featureId] = [];
    if (!grants[featureId].includes(mappedAction)) {
      grants[featureId].push(mappedAction);
    }
  }

  // 如果某 feature 的全部 actions 都被授权，用 ['*'] 替代
  for (const [fid, actions] of Object.entries(grants)) {
    const total = featureActionMap.get(fid) ?? [];
    if (total.length > 0 && total.every((a) => actions.includes(a))) {
      grants[fid] = ['*'];
    }
  }

  return grants;
}

/**
 * RoleVo → Role 映射（无需 menuIds 时的基础版，perms 用 0 占位）
 */
export function roleVoToRole(vo: RoleVo, menuCount = 0): Role {
  const isBuiltin = BUILTIN_CODES.has(vo.code);
  const tone: RoleTone = CODE_TONE_MAP[vo.code] ?? (isBuiltin ? 'info' : 'brand');
  return {
    id: vo.id,
    name_zh: vo.name,
    name_en: vo.name,
    builtin: isBuiltin,
    perms: menuCount,
    // 成员数 API 未提供，暂时显示 0
    assigned: 0,
    tone,
  };
}

// === 缺失 hook：GET /api/v1/roles/:id/menus ===

async function fetchRoleMenuIds(id: number): Promise<number[]> {
  // MSW 只有 PUT，没有 GET /roles/:id/menus，用裸 fetch + token 做降级处理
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
    // MSW 或后端暂无此接口时静默降级，返回空数组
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

// === 主 hook：角色列表 + 全量菜单 ===

export interface RolesAdapterResult {
  /** 转换后的角色列表 */
  roles: Role[];
  /** role.id → RoleGrants 映射（初始化为空，按需通过 useRoleGrants 填充） */
  grantsMap: Record<number, RoleGrants>;
  /** 全量菜单 ID → permissionCode 映射 */
  menuCodeMap: Map<number, string>;
  /** 全量 MenuVo 平铺列表（已递归展开） */
  allMenuIds: number[];
  isLoading: boolean;
  isError: boolean;
}

/**
 * 组合 useGetRole + useGetMenu，返回页面所需的基础数据
 * grants 初始为空对象，子组件按需调用 useRoleGrants(roleId) 获取已授权的 grants
 */
export function useRolesPageData(): RolesAdapterResult {
  const rolesQuery = useGetRole({ page: 1, size: 200 });
  const menuQuery = useGetMenu();

  const menuCodeMap: Map<number, string> = menuQuery.data
    ? collectPermCodes(menuQuery.data)
    : new Map();

  // 收集全量 menu ID 列表（用于 PUT /roles/:id/menus 时的 ID 集合参考）
  const allMenuIds: number[] = Array.from(menuCodeMap.keys());

  const roles: Role[] = rolesQuery.data?.content?.map((vo) => roleVoToRole(vo)) ?? [];

  // 初始 grantsMap：占位，等 useRoleGrants 懒加载填充
  const grantsMap: Record<number, RoleGrants> = Object.fromEntries(roles.map((r) => [r.id, {}]));

  return {
    roles,
    grantsMap,
    menuCodeMap,
    allMenuIds,
    isLoading: rolesQuery.isLoading || menuQuery.isLoading,
    isError: rolesQuery.isError || menuQuery.isError,
  };
}

/**
 * 懒加载某个角色的 RoleGrants（调用 GET /roles/:id/menus）
 * 在 detail / edit 视图按需调用
 */
export function useRoleGrants(roleId: number | null, menuCodeMap: Map<number, string>) {
  const menuIdsQuery = useRoleMenuIds(roleId);

  const grants: RoleGrants = (() => {
    if (!menuIdsQuery.data?.length) return {};
    const codes = menuIdsQuery.data
      .map((id) => menuCodeMap.get(id))
      .filter((c): c is string => !!c);
    return permCodesToGrants(codes);
  })();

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

/** 创建角色（POST /roles + PUT /roles/:id/menus） */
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
          // code 由后端自动生成或可传入，这里 omit 让后端生成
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

/** 更新角色元数据（PUT /roles/:id） */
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

/** 删除角色（DELETE /roles/:id） */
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

/**
 * 把 RoleGrants（UI 内部结构）转换回 menu ID 列表
 * 用于 PUT /roles/:id/menus 时的 payload
 *
 * 逻辑：遍历 grants 中已授权的 featureId，找到所有匹配的 MenuVo permissionCode，
 * 反查 menuCodeMap 拿 menu ID
 */
export function grantsToMenuIds(grants: RoleGrants, menuCodeMap: Map<number, string>): number[] {
  if (!grants || !menuCodeMap.size) return [];

  // 反转 menuCodeMap: permCode → id[]
  const codeToIds = new Map<string, number[]>();
  for (const [id, code] of menuCodeMap.entries()) {
    const existing = codeToIds.get(code) ?? [];
    existing.push(id);
    codeToIds.set(code, existing);
  }

  const moduleMap: Record<string, string> = {
    org: 'iam',
    expense: 'expense',
    workbench: 'workbench',
    data: 'log',
    sys: 'sys',
  };
  const resourceMap: Record<string, string> = {
    member: 'user',
    dept: 'dept',
    role: 'role',
    group: 'group',
    menu: 'menu',
    audit: 'operationLog',
    invoice: 'invoice',
    reim: 'reim',
    budget: 'budget',
    task: 'task',
    doc: 'doc',
    cal: 'cal',
    report: 'report',
    backup: 'backup',
    brand: 'brand',
    sso: 'sso',
    api: 'api',
    webhook: 'webhook',
  };
  const actionReverseMap: Record<string, string[]> = {
    view: ['list', 'detail', 'get', 'view'],
    create: ['add', 'create'],
    edit: ['update', 'edit'],
    delete: ['delete', 'remove'],
    approve: ['approve'],
    export: ['export'],
    assign: ['assign', 'assignMenu', 'assignRole'],
  };

  const resultIds = new Set<number>();

  for (const [featureId, actions] of Object.entries(grants)) {
    if (!actions.length) continue;
    const [modulePart, resourcePart] = featureId.split('.');
    if (!modulePart || !resourcePart) continue;

    const apiModule = moduleMap[modulePart] ?? modulePart;
    const apiResource = resourceMap[resourcePart] ?? resourcePart;

    // expandGrant 展开 ['*']
    const expandedActions = actions.includes('*')
      ? (['view', 'create', 'edit', 'delete', 'approve', 'export', 'assign'] as const).filter(
          (a) => {
            // 只保留 PERM_CATALOG 里该 feature 支持的 action
            for (const m of PERM_CATALOG) {
              const f = m.children.find((c) => c.id === featureId);
              if (f) return f.actions.includes(a as string);
            }
            return false;
          },
        )
      : actions;

    for (const action of expandedActions) {
      const candidates = actionReverseMap[action] ?? [action];
      for (const apiAction of candidates) {
        const permCode = `${apiModule}:${apiResource}:${apiAction}`;
        const ids = codeToIds.get(permCode);
        if (ids) for (const id of ids) resultIds.add(id);
      }
    }
  }

  return Array.from(resultIds);
}
