import type { AppPermission } from '@mb/api-sdk';
import type { MenuNode } from '@mb/app-shell';

const PATH_BY_PERMISSION: Partial<Record<AppPermission, string>> = {
  // Plan B: 用户管理 + 部门管理 合一为 /system/members（成员与部门）
  'iam:user:list': '/system/members',
  'iam:dept:list': '/system/members',
  'iam:role:list': '/system/roles',
  'iam:menu:list': '/system/menus',
  'notice:notice:list': '/notices',
  'exam:exam:list': '/system/exams',
  'warehouse:warehouse:list': '/warehouses',
};

export function resolveMenuHref(node: MenuNode): string | null {
  if (node.permissionCode && PATH_BY_PERMISSION[node.permissionCode]) {
    return PATH_BY_PERMISSION[node.permissionCode] ?? null;
  }

  if (node.name === '微信绑定') {
    return '/settings/wechat-bind';
  }

  return null;
}
