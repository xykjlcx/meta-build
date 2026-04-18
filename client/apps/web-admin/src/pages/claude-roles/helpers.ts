// 权限计算辅助 —— 从 prototype roles.jsx 第 7~39 行 1:1 移植

import { MEMBERS, PERM_CATALOG } from '../../data/claude-demo-data';
import type { Member, PermFeature, RoleGrants } from './types';

// 展开 ["*"] 为全部 actions
export function expandGrant(featureId: string, actions: string[] | undefined): string[] {
  if (!actions) return [];
  if (actions.includes('*')) {
    const feat = findFeature(featureId);
    return feat ? feat.actions.slice() : [];
  }
  return actions.slice();
}

export function findFeature(featureId: string): PermFeature | null {
  for (const m of PERM_CATALOG) {
    const f = m.children.find((c) => c.id === featureId);
    if (f) return f;
  }
  return null;
}

// 统计 grants 中已授权的 action 总数
export function countGranted(grants: RoleGrants): number {
  let n = 0;
  for (const fid in grants) n += expandGrant(fid, grants[fid]).length;
  return n;
}

// 统计全部 catalog 的 action 总数
export function countTotalActions(): number {
  let n = 0;
  for (const m of PERM_CATALOG) for (const f of m.children) n += f.actions.length;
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
