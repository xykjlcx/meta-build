// 公告模块 — 类型定义
// 从 prototype announcements_data.jsx 1:1 移植，并扩展后端字段映射

// ---- 视图状态 ----
export type ViewMode = 'list' | 'detail' | 'editor';

export interface ViewState {
  mode: ViewMode;
  /** 详情页 notice id */
  id?: number;
  /** 编辑器页 notice id（null = 新建） */
  editId?: number | null;
}

// ---- 元数据（与 prototype 对齐）----
export interface AnnCategory {
  id: string;
  zh: string;
  en: string;
  icon: string;
  tone: string;
}

export interface AnnPriority {
  id: string;
  zh: string;
  en: string;
  tone: string;
}

export interface AnnStatus {
  id: string;
  zh: string;
  en: string;
  tone: string;
}

export interface AnnChannel {
  id: string;
  zh: string;
  en: string;
  icon: string;
  default: boolean;
}

// ---- 受众配置 ----
export interface AudienceConfig {
  type: 'all' | 'custom';
  /** 后端 NoticeTarget[] 中 targetType='ROLE' 对应的角色 id */
  roles: number[];
  /** 后端 NoticeTarget[] 中 targetType='DEPT' 对应的部门 id */
  depts: number[];
}

// ---- 公告统计 ----
export interface AnnStats {
  views: number;
  reads: number;
  total_targets: number;
  comments: number;
  reactions: number;
}

// ---- 统一公告 shape（prototype-aligned，从 API NoticeVo/NoticeDetailVo 适配而来）----
export interface AnnItem {
  id: number;
  title: string;
  /** 摘要（前端生成：content 前 120 字） */
  summary: string;
  content: string;
  category: string;
  priority: string;
  status: string; // 'draft' | 'review' | 'published' | 'archived' | 'revoked'
  pinned: boolean;
  cover_tone: string;
  audience: AudienceConfig;
  channels: string[];
  /** createdByName */
  author: string;
  published_at: string | null;
  scheduled_at: string | null;
  expires_at: string | null;
  stats: AnnStats;
}

// ---- 编辑器表单数据 ----
export interface EditorFormData {
  title: string;
  content: string;
  category: string;
  priority: string;
  cover_tone: string;
  audience: AudienceConfig;
  channels: string[];
  scheduled_at: string;
  expires_at: string;
  pinned: boolean;
}

export type Lang = 'zh' | 'en';
