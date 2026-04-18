// 1:1 移植自 prototype menus.jsx 的 INITIAL_MENU_TREE 数据结构
// 菜单节点支持三种 type：group / menu / action

import type { ClaudeIconName } from '../../components/claude-icon';

export type MenuType = 'group' | 'menu' | 'action';
export type MenuStatus = 'active' | 'disabled' | 'hidden';

export interface MenuNode {
  id: string;
  name_zh: string;
  name_en: string;
  path: string;
  icon: ClaudeIconName;
  type: MenuType;
  status: MenuStatus;
  order: number;
  perm: string;
  children?: MenuNode[];
}

// 渲染用扁平化后的行
export interface FlatMenuRow extends MenuNode {
  depth: number;
}

// Editor 的三种模式：新建顶级 / 编辑既有 / 新增子项
export type EditorMode =
  | { mode: 'create' }
  | { mode: 'edit'; node: MenuNode }
  | { mode: 'child'; parent: MenuNode };

// Editor 表单值（没有 id/children）
export interface MenuFormValue {
  name_zh: string;
  name_en: string;
  type: MenuType;
  icon: ClaudeIconName;
  path: string;
  perm: string;
  status: MenuStatus;
  order: number;
}
