// 公告模块 — 常量（对齐 prototype announcements_data.jsx）
import type { AnnCategory, AnnChannel, AnnPriority, AnnStatus } from './types';

export const CATEGORIES: AnnCategory[] = [
  { id: 'policy', zh: '制度公告', en: 'Policy', icon: 'shield', tone: 'danger' },
  { id: 'product', zh: '产品更新', en: 'Product', icon: 'sparkle', tone: 'brand' },
  { id: 'event', zh: '活动通知', en: 'Event', icon: 'bell', tone: 'warning' },
  { id: 'ops', zh: '运维通知', en: 'Operations', icon: 'settings', tone: 'info' },
  { id: 'hr', zh: '人事公告', en: 'HR', icon: 'users', tone: 'success' },
  { id: 'other', zh: '其他', en: 'Other', icon: 'tag', tone: 'info' },
];

export const PRIORITIES: AnnPriority[] = [
  { id: 'urgent', zh: '紧急', en: 'Urgent', tone: 'danger' },
  { id: 'high', zh: '重要', en: 'High', tone: 'warning' },
  { id: 'normal', zh: '普通', en: 'Normal', tone: 'info' },
  { id: 'low', zh: '低', en: 'Low', tone: 'muted' },
];

export const STATUSES: AnnStatus[] = [
  { id: 'draft', zh: '草稿', en: 'Draft', tone: 'muted' },
  { id: 'review', zh: '待审核', en: 'In review', tone: 'warning' },
  { id: 'published', zh: '已发布', en: 'Published', tone: 'success' },
  { id: 'revoked', zh: '已撤回', en: 'Revoked', tone: 'danger' },
  { id: 'archived', zh: '已归档', en: 'Archived', tone: 'muted' },
];

export const CHANNELS: AnnChannel[] = [
  { id: 'inapp', zh: '站内消息', en: 'In-app', icon: 'bell', default: true },
  { id: 'email', zh: '邮件', en: 'Email', icon: 'mail', default: true },
  { id: 'sms', zh: '短信', en: 'SMS', icon: 'phone', default: false },
  { id: 'push', zh: 'App 推送', en: 'Push', icon: 'msg', default: false },
  { id: 'top', zh: '首页置顶', en: 'Pin to home', icon: 'home', default: false },
];

export const COVER_TONES = [
  '#D97757',
  '#5b8def',
  '#16a085',
  '#e67e22',
  '#8e44ad',
  '#c0392b',
  '#1abc9c',
  '#7f8c8d',
];

/** API status 数值 → 前端 string */
export const API_STATUS_MAP: Record<number, string> = {
  0: 'draft',
  1: 'published',
  2: 'revoked',
};

/** 前端 string → API status 数值（查询筛选用） */
export const STATUS_TO_NUM: Record<string, number> = {
  draft: 0,
  published: 1,
  revoked: 2,
};
