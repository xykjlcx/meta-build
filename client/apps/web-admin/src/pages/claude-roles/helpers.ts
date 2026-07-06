// 权限计算辅助 —— 所有函数接受 catalog 参数，从真实菜单派生

import { MEMBERS } from '../../data/claude-demo-data';
import type { Member, PermFeature, PermModule, RoleGrants } from './types';

// 展开 ["*"] 为全部 actions
export function expandGrant(
  featureId: string,
  actions: string[] | undefined,
  catalog: PermModule[],
): string[] {
  if (!actions) return [];
  if (actions.includes('*')) {
    const feat = findFeature(featureId, catalog);
    return feat ? feat.actions.slice() : [];
  }
  return actions.slice();
}

export function findFeature(featureId: string, catalog: PermModule[]): PermFeature | null {
  for (const m of catalog) {
    const f = m.children.find((c) => c.id === featureId);
    if (f) return f;
  }
  return null;
}

// 统计 grants 中已授权的 action 总数
export function countGranted(grants: RoleGrants, catalog: PermModule[]): number {
  let n = 0;
  for (const fid in grants) n += expandGrant(fid, grants[fid], catalog).length;
  return n;
}

// 统计全部 catalog 的 action 总数
export function countTotalActions(catalog: PermModule[]): number {
  let n = 0;
  for (const m of catalog) for (const f of m.children) n += f.actions.length;
  return n;
}

// 确定性抽样:为每个 role 返回若干 member 作为 mock 分配结果
export function membersForRole(roleId: number): Member[] {
  const pool = MEMBERS;
  const sample: Record<number, number[]> = {
    1: [0, 2],
    2: [1, 3, 5, 0, 6, 7],
    3: [2, 3, 4, 5],
    4: [0, 1, 2, 3, 4, 5, 6, 7],
    5: [3, 6, 7],
    6: [5, 7, 4, 1],
  };
  return (sample[roleId] || [])
    .map((i) => pool[i % pool.length])
    .filter((m): m is Member => m !== undefined);
}

// 动作标签 —— 覆盖真实后端的动作名
export const REAL_ACTION_LABELS: Record<string, { zh: string; en: string }> = {
  list: { zh: '查看', en: 'View' },
  detail: { zh: '详情', en: 'Detail' },
  get: { zh: '查看', en: 'View' },
  view: { zh: '查看', en: 'View' },
  add: { zh: '新建', en: 'Create' },
  create: { zh: '新建', en: 'Create' },
  update: { zh: '编辑', en: 'Edit' },
  edit: { zh: '编辑', en: 'Edit' },
  delete: { zh: '删除', en: 'Delete' },
  remove: { zh: '删除', en: 'Delete' },
  approve: { zh: '审批', en: 'Approve' },
  export: { zh: '导出', en: 'Export' },
  import: { zh: '导入', en: 'Import' },
  assign: { zh: '分配', en: 'Assign' },
  assignRole: { zh: '分配角色', en: 'Assign Role' },
  assignMenu: { zh: '分配菜单', en: 'Assign Menu' },
  resetPassword: { zh: '重置密码', en: 'Reset Pwd' },
  enable: { zh: '启用', en: 'Enable' },
  disable: { zh: '禁用', en: 'Disable' },
  publish: { zh: '发布', en: 'Publish' },
  revoke: { zh: '撤回', en: 'Revoke' },
  pin: { zh: '置顶', en: 'Pin' },
  duplicate: { zh: '复制', en: 'Duplicate' },
};

export function actionLabel(action: string, lang: 'zh' | 'en'): string {
  const entry = REAL_ACTION_LABELS[action];
  return entry ? entry[lang] : action;
}
