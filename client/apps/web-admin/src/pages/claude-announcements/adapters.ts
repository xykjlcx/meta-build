// 公告模块 — 适配器
// 把 API NoticeVo / NoticeDetailVo 映射到 prototype-aligned AnnItem
// 后端缺失的字段（category/priority/channels）用 fallback 补全

import type { NoticeDetailVo, NoticeVo } from '@mb/api-sdk';
import { API_STATUS_MAP } from './constants';
import { defaultCoverTone, extractSummary } from './helpers';
import type { AnnItem, AudienceConfig } from './types';

// ---- 辅助 ----

function mapStatus(n: number | undefined): string {
  return API_STATUS_MAP[n ?? 0] ?? 'draft';
}

function mapAudience(targets: NoticeDetailVo['targets']): AudienceConfig {
  if (!targets || targets.length === 0) return { type: 'all', roles: [], depts: [] };
  const hasAll = targets.some((t) => t.targetType === 'ALL');
  if (hasAll) return { type: 'all', roles: [], depts: [] };

  const roles: number[] = [];
  const depts: number[] = [];
  for (const t of targets) {
    if (t.targetType === 'ROLE' && t.targetId != null) roles.push(t.targetId);
    if (t.targetType === 'DEPT' && t.targetId != null) depts.push(t.targetId);
  }
  if (roles.length === 0 && depts.length === 0) return { type: 'all', roles: [], depts: [] };
  return { type: 'custom', roles, depts };
}

// ---- 列表 item 适配（NoticeVo — 无 content/targets/attachments）----
export function adaptNoticeVo(vo: NoticeVo): AnnItem {
  const status = mapStatus(vo.status);
  return {
    id: vo.id ?? 0,
    title: vo.title ?? '（无标题）',
    summary: '', // list 接口无 content，留空
    content: '',
    category: 'other', // list 接口无 category，前端不显示分类筛选会错，但后端不支持时保守 fallback
    priority: 'normal',
    status,
    pinned: vo.pinned ?? false,
    cover_tone: defaultCoverTone('other'),
    audience: { type: 'all', roles: [], depts: [] },
    channels: ['inapp', 'email'],
    author: vo.createdByName ?? '',
    published_at: vo.startTime ?? null,
    scheduled_at: null,
    expires_at: vo.endTime ?? null,
    stats: {
      views: 0,
      reads: vo.readCount ?? 0,
      total_targets: vo.recipientCount ?? 0,
      comments: 0,
      reactions: 0,
    },
  };
}

// ---- 详情 item 适配（NoticeDetailVo — 包含 content/targets）----
export function adaptNoticeDetailVo(vo: NoticeDetailVo): AnnItem {
  const status = mapStatus(vo.status);
  const audience = mapAudience(vo.targets);
  const content = vo.content ?? '';
  const category = 'other'; // 后端暂无 category 字段，统一用 other
  return {
    id: vo.id ?? 0,
    title: vo.title ?? '（无标题）',
    summary: extractSummary(content),
    content,
    category,
    priority: 'normal',
    status,
    pinned: vo.pinned ?? false,
    cover_tone: defaultCoverTone(category),
    audience,
    channels: ['inapp', 'email'],
    author: vo.createdByName ?? '',
    published_at: vo.startTime ?? null,
    scheduled_at: null,
    expires_at: vo.endTime ?? null,
    stats: {
      views: 0,
      reads: vo.readCount ?? 0,
      total_targets: vo.recipientCount ?? 0,
      comments: 0,
      reactions: 0,
    },
  };
}
