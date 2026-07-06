// 1:1 移植自 prototype menus.jsx 的树操作工具函数
// treeMap / findNodePath / removeNode / updateNode / addChild / collectIds / genId

import type { MenuNode } from './types';

export function findNodePath(nodes: MenuNode[], id: string, path: MenuNode[] = []): MenuNode[] | null {
  for (const n of nodes) {
    const p: MenuNode[] = [...path, n];
    if (n.id === id) return p;
    if (n.children) {
      const found = findNodePath(n.children, id, p);
      if (found) return found;
    }
  }
  return null;
}

export function removeNode(nodes: MenuNode[], id: string): MenuNode[] {
  return nodes
    .map((n): MenuNode | null => {
      if (n.id === id) return null;
      if (n.children) return { ...n, children: removeNode(n.children, id) };
      return n;
    })
    .filter((n): n is MenuNode => n !== null);
}

export function updateNode(nodes: MenuNode[], id: string, patch: Partial<MenuNode>): MenuNode[] {
  return nodes.map((n) => {
    if (n.id === id) return { ...n, ...patch };
    if (n.children) return { ...n, children: updateNode(n.children, id, patch) };
    return n;
  });
}

export function addChild(nodes: MenuNode[], parentId: string, child: MenuNode): MenuNode[] {
  return nodes.map((n) => {
    if (n.id === parentId) {
      const kids = n.children ?? [];
      return { ...n, children: [...kids, child] };
    }
    if (n.children) return { ...n, children: addChild(n.children, parentId, child) };
    return n;
  });
}

export function collectIds(nodes: MenuNode[], out: Set<string> = new Set()): Set<string> {
  for (const n of nodes) {
    out.add(n.id);
    if (n.children) collectIds(n.children, out);
  }
  return out;
}

export function genId(): string {
  return 'm-' + Math.random().toString(36).slice(2, 9);
}

// ---------- Seed tree ----------
// prototype INITIAL_MENU_TREE 原样搬过来
export const INITIAL_MENU_TREE: MenuNode[] = [
  {
    id: 'm-overview',
    name_zh: '企业概览',
    name_en: 'Overview',
    path: '/overview',
    icon: 'chart',
    type: 'menu',
    status: 'active',
    order: 1,
    perm: 'org:view',
  },
  {
    id: 'm-org',
    name_zh: '组织架构',
    name_en: 'Organization',
    path: '/org',
    icon: 'org',
    type: 'group',
    status: 'active',
    order: 2,
    perm: 'org:*',
    children: [
      {
        id: 'm-members',
        name_zh: '成员与部门',
        name_en: 'Members & Departments',
        path: '/org/members',
        icon: 'users',
        type: 'menu',
        status: 'active',
        order: 1,
        perm: 'org:member:*',
        children: [
          {
            id: 'm-mem-list',
            name_zh: '成员列表',
            name_en: 'Member list',
            path: '/org/members/list',
            icon: 'list',
            type: 'action',
            status: 'active',
            order: 1,
            perm: 'org:member:list',
          },
          {
            id: 'm-mem-invite',
            name_zh: '邀请成员',
            name_en: 'Invite member',
            path: '/org/members/invite',
            icon: 'user_plus',
            type: 'action',
            status: 'active',
            order: 2,
            perm: 'org:member:create',
          },
          {
            id: 'm-mem-import',
            name_zh: '批量导入',
            name_en: 'Bulk import',
            path: '/org/members/import',
            icon: 'upload',
            type: 'action',
            status: 'disabled',
            order: 3,
            perm: 'org:member:import',
          },
        ],
      },
      {
        id: 'm-roles',
        name_zh: '角色管理',
        name_en: 'Roles',
        path: '/org/roles',
        icon: 'shield',
        type: 'menu',
        status: 'active',
        order: 2,
        perm: 'org:role:*',
      },
      {
        id: 'm-groups',
        name_zh: '用户组管理',
        name_en: 'User Groups',
        path: '/org/groups',
        icon: 'org',
        type: 'menu',
        status: 'active',
        order: 3,
        perm: 'org:group:*',
      },
      {
        id: 'm-units',
        name_zh: '单位管理',
        name_en: 'Business Units',
        path: '/org/units',
        icon: 'building',
        type: 'menu',
        status: 'hidden',
        order: 4,
        perm: 'org:unit:*',
      },
    ],
  },
  {
    id: 'm-ext',
    name_zh: '对外协作',
    name_en: 'External',
    path: '/external',
    icon: 'link',
    type: 'group',
    status: 'active',
    order: 3,
    perm: 'ext:*',
    children: [
      {
        id: 'm-rel',
        name_zh: '关联组织',
        name_en: 'Related orgs',
        path: '/external/related',
        icon: 'link',
        type: 'menu',
        status: 'active',
        order: 1,
        perm: 'ext:related:*',
      },
    ],
  },
  {
    id: 'm-workspace',
    name_zh: '工作空间',
    name_en: 'Workspace',
    path: '/workspace',
    icon: 'board',
    type: 'group',
    status: 'active',
    order: 4,
    perm: 'ws:*',
    children: [
      {
        id: 'm-meeting',
        name_zh: '会议室',
        name_en: 'Meeting rooms',
        path: '/workspace/meeting',
        icon: 'video',
        type: 'menu',
        status: 'active',
        order: 1,
        perm: 'ws:meeting:*',
      },
      {
        id: 'm-workbench',
        name_zh: '工作台',
        name_en: 'Workbench',
        path: '/workspace/workbench',
        icon: 'board',
        type: 'menu',
        status: 'active',
        order: 2,
        perm: 'ws:wb:*',
      },
    ],
  },
  {
    id: 'm-expense',
    name_zh: '费用中心',
    name_en: 'Expense',
    path: '/expense',
    icon: 'wallet',
    type: 'menu',
    status: 'active',
    order: 5,
    perm: 'expense:*',
  },
  {
    id: 'm-ai',
    name_zh: 'AI 使用管理',
    name_en: 'AI Usage',
    path: '/ai',
    icon: 'sparkle',
    type: 'menu',
    status: 'active',
    order: 6,
    perm: 'ai:*',
  },
  {
    id: 'm-storage',
    name_zh: '存储空间',
    name_en: 'Storage',
    path: '/storage',
    icon: 'cloud',
    type: 'menu',
    status: 'active',
    order: 7,
    perm: 'storage:*',
  },
  {
    id: 'm-security',
    name_zh: '安全',
    name_en: 'Security',
    path: '/security',
    icon: 'lock',
    type: 'menu',
    status: 'active',
    order: 8,
    perm: 'security:*',
  },
  {
    id: 'm-compliance',
    name_zh: '合规',
    name_en: 'Compliance',
    path: '/compliance',
    icon: 'check_double',
    type: 'menu',
    status: 'disabled',
    order: 9,
    perm: 'compliance:*',
  },
];
