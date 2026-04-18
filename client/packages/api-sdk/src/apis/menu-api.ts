import { getClient } from '../config';
import type { MenuCreateCmd } from '../generated/models';
import type { CurrentUserMenuVo, MenuVo } from '../types/menu';

/** 更新菜单的请求体（PUT /api/v1/menus/:id，orval 未生成对应 UpdateCmd） */
export interface MenuUpdateCmd {
  parentId?: number;
  name?: string;
  permissionCode?: string | null;
  menuType?: string;
  icon?: string | null;
  sortOrder?: number;
  visible?: boolean;
}

export const menuApi = {
  /** 获取当前用户菜单树+权限列表（GET /menus/current-user，需认证） */
  queryCurrentUserMenu(): Promise<CurrentUserMenuVo> {
    return getClient().request('/api/v1/menus/current-user');
  },

  /** 获取菜单树（需 iam:menu:list 权限） */
  tree(): Promise<MenuVo[]> {
    return getClient().request('/api/v1/menus');
  },

  /** 获取单个菜单详情 */
  getById(id: number): Promise<MenuVo> {
    return getClient().request(`/api/v1/menus/${id}`);
  },

  /** 创建菜单（POST /api/v1/menus） */
  create(cmd: MenuCreateCmd): Promise<MenuVo> {
    return getClient().request('/api/v1/menus', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cmd),
    });
  },

  /** 更新菜单（PUT /api/v1/menus/:id，orval 未生成此 hook） */
  update(id: number, cmd: MenuUpdateCmd): Promise<MenuVo> {
    return getClient().request(`/api/v1/menus/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cmd),
    });
  },
};
