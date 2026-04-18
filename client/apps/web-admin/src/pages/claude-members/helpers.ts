// 1:1 移植自 claude-design-test01/components/members_dialogs.jsx 中的 pure helper

import type { Department } from './types';

/** buildDeptLabel — 构建部门路径（不含 root / Acme Inc.） */
export function buildDeptLabel(
  id: string,
  departments: Department[],
  langKey: 'zh' | 'en',
): string {
  const parts: string[] = [];
  let cur: Department | undefined = departments.find((d) => d.id === id);
  while (cur) {
    parts.unshift(langKey === 'zh' ? cur.name_zh : cur.name_en);
    cur = cur.parent ? departments.find((dd) => dd.id === cur!.parent) : undefined;
  }
  return parts.slice(1).join(' / ') || parts[0] || '';
}

/** pickColor — 按首字符 charCode 取调色板颜色 */
export function pickColor(code: number): string {
  const palette = [
    '#D97757',
    '#5b8def',
    '#6f42c1',
    '#1abc9c',
    '#e67e22',
    '#16a085',
    '#8e44ad',
    '#2ecc71',
    '#D4A574',
    '#8B9D7F',
    '#7B9EA8',
    '#C68B6F',
  ];
  return palette[Math.abs(code) % palette.length] ?? palette[0]!;
}

/** computeDepth — 根据父节点计算新 dept 的 depth */
export function computeDepth(parentId: string | null, arr: Department[]): number {
  if (!parentId || parentId === 'root') return parentId === 'root' ? 1 : 0;
  const p = arr.find((x) => x.id === parentId);
  return p ? p.depth + 1 : 1;
}
