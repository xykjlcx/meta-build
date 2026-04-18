// adapter：将 API 响应（UserVo / DeptVo）转成页面期待的 Member / Department shape
// 设计原则：页面 JSX 零修改，所有字段映射在此集中处理

import { useMemo } from 'react';

import { useGetDept, useGetUser } from '@mb/api-sdk';
import type { DeptVo, UserVo } from '@mb/api-sdk';

import { pickColor } from './helpers';
import type { Department, Member } from './types';

// ---- 工具函数 ----

/** 派生首字母缩写（取 nickname/username 第一个汉字或字母，最多 2 个） */
function deriveInitials(user: UserVo): string {
  const name = user.nickname || user.username;
  // 中文：取前 1-2 个字符
  const cjk = name.match(/[\u4e00-\u9fa5]/g);
  if (cjk && cjk.length > 0) return cjk.slice(0, 2).join('');
  // 英文：取每个单词首字母，最多 2 个
  const words = name.trim().split(/\s+/);
  return words
    .map((w) => w[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('');
}

/** status 数字 → 字符串；API 1=active，0=disabled，其他=pending */
function adaptStatus(status: number): Member['status'] {
  if (status === 1) return 'active';
  if (status === 0) return 'disabled';
  return 'pending';
}

/** 递归压平 DeptVo 树为数组，并附加计算好的 depth */
function flattenDeptTree(tree: DeptVo[], depth = 0): Department[] {
  const result: Department[] = [];
  for (const node of tree) {
    result.push({
      id: String(node.id),
      name_zh: node.name,
      name_en: node.name,
      count: 0, // 由页面层 deptCounts memo 重新计算
      depth,
      parent: node.parentId !== null ? String(node.parentId) : null,
      leader_id: node.leaderUserId,
    });
    if (node.children.length > 0) {
      result.push(...flattenDeptTree(node.children, depth + 1));
    }
  }
  return result;
}

/** 构建 deptId → dept 的查找表（字符串 key） */
function buildDeptMap(depts: Department[]): Map<string, Department> {
  return new Map(depts.map((d) => [d.id, d]));
}

/** 将 UserVo 转换为页面 Member，需要提供已压平的 depts 查找表 */
function adaptUser(user: UserVo, deptMap: Map<string, Department>): Member {
  const deptKey = user.deptId !== null ? String(user.deptId) : '';
  const dept = deptMap.get(deptKey);

  return {
    id: user.id,
    name_zh: user.nickname || user.username,
    name_en: user.nickname || user.username,
    initials: deriveInitials(user),
    // 基于 id hash 保证颜色稳定（不随顺序变化）
    color: pickColor(user.id),
    phone: user.phone ?? '',
    email: user.email ?? '',
    dept_id: deptKey || 'root',
    dept_zh: dept?.name_zh ?? '—',
    dept_en: dept?.name_en ?? '—',
    // role 暂无直接字段，显示占位（TODO: 接 GET /api/v1/users/{id}/roles）
    role: '—',
    title_zh: '—',
    title_en: '—',
    employee_no: `E${String(user.id).padStart(4, '0')}`,
    join_date: user.createdAt.slice(0, 10),
    status: adaptStatus(user.status),
    last: user.updatedAt.slice(0, 10),
  };
}

// ---- 主 hook ----

export interface MembersPageData {
  members: Member[];
  departments: Department[];
  isLoading: boolean;
  isError: boolean;
}

/**
 * useMembersPageData
 * 封装 useGetUser + useGetDept，返回页面期待的 shape。
 * 加载中返回空数组，保持页面渲染稳定。
 */
export function useMembersPageData(): MembersPageData {
  // 一次性拉取全量用户（size=1000），MSW mock 只有 25 条，生产环境酌情分页
  const {
    data: userPage,
    isLoading: loadingUsers,
    isError: errorUsers,
  } = useGetUser({
    page: 1,
    size: 1000,
  });
  const { data: deptTree, isLoading: loadingDepts, isError: errorDepts } = useGetDept();

  const departments = useMemo(() => flattenDeptTree(deptTree ?? []), [deptTree]);

  const members = useMemo(() => {
    const deptMap = buildDeptMap(departments);
    return (userPage?.content ?? []).map((u) => adaptUser(u, deptMap));
  }, [userPage, departments]);

  return {
    members,
    departments,
    isLoading: loadingUsers || loadingDepts,
    isError: errorUsers || errorDepts,
  };
}
