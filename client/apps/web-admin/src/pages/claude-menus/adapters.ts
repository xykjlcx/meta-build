// adapters.ts — menus 业务页的 API 适配层
// 职责：1) MenuVo → MenuNode 字段映射  2) 封装 CRUD mutation hooks
// 不包含任何 JSX / 视觉逻辑

import {
  getGetMenuQueryKey,
  menuApi,
  useDeleteMenuById,
  useGetMenu,
  usePostMenu,
} from '@mb/api-sdk';
import type { MenuCreateCmd, MenuUpdateCmd, MenuVo } from '@mb/api-sdk';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { ClaudeIconName } from '../../components/claude-icon';
import type { MenuFormValue, MenuNode, MenuStatus, MenuType } from './types';

// ── 字段映射 ──────────────────────────────────────────────────────────────

/** 服务端 menuType 字符串 → 页面 MenuType */
function toMenuType(menuType: string): MenuType {
  if (menuType === 'DIRECTORY') return 'group';
  if (menuType === 'BUTTON') return 'action';
  return 'menu'; // MENU 以及未知值 fallback
}

/** 服务端 visible → 页面 MenuStatus */
function toMenuStatus(visible: boolean | null): MenuStatus {
  // 服务端无 hidden 概念，visible=null 视为 disabled
  return visible === true ? 'active' : 'disabled';
}

/** 服务端 icon 字符串（任意）→ ClaudeIconName，不认识的 fallback 到 'menu' */
function toClaudeIcon(icon: string | null): ClaudeIconName {
  const VALID_ICONS = new Set<string>([
    'search',
    'bell',
    'help',
    'grid',
    'msg',
    'inbox',
    'chart',
    'building',
    'users',
    'shield',
    'org',
    'tag',
    'settings',
    'link',
    'video',
    'board',
    'dollar',
    'sparkle',
    'cloud',
    'lock',
    'check',
    'check_double',
    'compass',
    'chevron_right',
    'chevron_down',
    'chevron_left',
    'chevron_up',
    'plus',
    'dots',
    'filter',
    'arrow_up',
    'arrow_down',
    'arrow_right',
    'trend_up',
    'activity',
    'list',
    'grid_view',
    'tree',
    'menu',
    'x',
    'download',
    'upload',
    'mail',
    'phone',
    'user_plus',
    'key',
    'eye',
    'edit',
    'trash',
    'palette',
    'layout',
    'globe',
    'rows',
    'sun',
    'moon',
    'pie',
    'lightning',
    'command',
    'spark',
    'wallet',
    'bookmark',
    'copy',
    'home',
    'send',
    'save',
  ]);
  if (icon && VALID_ICONS.has(icon)) return icon as ClaudeIconName;
  return 'menu';
}

/** 递归将 MenuVo 树映射到 MenuNode 树 */
export function menuVoToNode(vo: MenuVo): MenuNode {
  return {
    id: String(vo.id),
    name_zh: vo.name,
    name_en: vo.name,
    path: '', // 服务端 MenuVo 无 path 字段
    icon: toClaudeIcon(vo.icon),
    type: toMenuType(vo.menuType),
    status: toMenuStatus(vo.visible),
    order: vo.sortOrder ?? 0,
    perm: vo.permissionCode ?? '',
    children: vo.children.length > 0 ? vo.children.map(menuVoToNode) : undefined,
  };
}

// ── 页面 MenuFormValue / MenuNode → 服务端命令 ────────────────────────────

/** 页面 MenuType → 服务端 menuType 字符串 */
function fromMenuType(type: MenuType): string {
  if (type === 'group') return 'DIRECTORY';
  if (type === 'action') return 'BUTTON';
  return 'MENU';
}

/** 页面 MenuStatus → 服务端 visible */
function fromMenuStatus(status: MenuStatus): boolean {
  return status === 'active';
}

// ── 主数据 hook ───────────────────────────────────────────────────────────

export interface MenusPageData {
  menuTree: MenuNode[];
  isLoading: boolean;
}

/** 拉全量菜单树并转换为页面格式 */
export function useMenusPageData(): MenusPageData {
  const { data, isLoading } = useGetMenu();
  // 重要：用 useMemo 保持引用稳定，否则 parent useEffect([serverTree]) 会死循环
  const menuTree = useMemo(() => (data ?? []).map(menuVoToNode), [data]);
  return { menuTree, isLoading };
}

// ── Create mutation ───────────────────────────────────────────────────────

export function useCreateMenu() {
  const queryClient = useQueryClient();
  const mutation = usePostMenu();

  const create = async (form: MenuFormValue, parentId: string | null) => {
    const cmd: MenuCreateCmd = {
      parentId: parentId ? Number(parentId) : undefined,
      name: form.name_zh,
      permissionCode: form.perm || undefined,
      menuType: fromMenuType(form.type),
      icon: form.icon || undefined,
      sortOrder: form.order,
      visible: fromMenuStatus(form.status),
    };
    const result = await mutation.mutateAsync({ data: cmd });
    await queryClient.invalidateQueries({ queryKey: getGetMenuQueryKey() });
    return result;
  };

  return { create, isPending: mutation.isPending };
}

// ── Update mutation（PUT /api/v1/menus/:id，orval 未生成，通过 menuApi 手写）──

export function useUpdateMenu() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ['putMenuById'],
    mutationFn: async ({ id, cmd }: { id: string; cmd: MenuUpdateCmd }) => {
      return menuApi.update(Number(id), cmd);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: getGetMenuQueryKey() });
    },
  });
}

/** MenuFormValue patch → MenuUpdateCmd（供 menus-page.tsx 调用） */
export function buildUpdateCmd(form: MenuFormValue): MenuUpdateCmd {
  return {
    name: form.name_zh,
    permissionCode: form.perm || null,
    menuType: fromMenuType(form.type),
    icon: form.icon || null,
    sortOrder: form.order,
    visible: fromMenuStatus(form.status),
  };
}

// ── Delete mutation ───────────────────────────────────────────────────────

export function useRemoveMenu() {
  const queryClient = useQueryClient();
  const mutation = useDeleteMenuById();

  const remove = async (id: string) => {
    const result = await mutation.mutateAsync({ id: Number(id) });
    await queryClient.invalidateQueries({ queryKey: getGetMenuQueryKey() });
    return result;
  };

  return { remove, isPending: mutation.isPending };
}
