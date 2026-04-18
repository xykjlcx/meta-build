// 类型定义 —— 从 prototype data.jsx 反推，与 @/data/claude-demo-data 的结构对齐

export type RoleTone = 'brand' | 'success' | 'warning' | 'danger' | 'info';

export interface Role {
  id: number;
  name_zh: string;
  name_en: string;
  builtin: boolean;
  perms: number;
  assigned: number;
  tone: RoleTone;
}

export interface PermFeature {
  id: string;
  name_zh: string;
  name_en: string;
  actions: string[];
}

export interface PermModule {
  id: string;
  name_zh: string;
  name_en: string;
  icon: string;
  children: PermFeature[];
}

// feature.id -> 被授权的 actions，["*"] 代表全部
export type RoleGrants = Record<string, string[]>;

export interface Member {
  id: number;
  name_zh: string;
  name_en: string;
  initials: string;
  color: string;
  phone: string;
  email: string;
  dept_id: string;
  dept_zh: string;
  dept_en: string;
  role_id: number;
  role: string;
  title_zh: string;
  title_en: string;
  employee_no: string;
  join_date: string;
  status: string;
  last: string;
}

export type Lang = 'zh' | 'en';

export type RoleView = 'list' | 'detail' | 'edit' | 'create';
export type WizardStep = 'basic' | 'perms' | 'review';
export type DetailTab = 'overview' | 'perms' | 'members' | 'activity';
export type TriState = 'none' | 'some' | 'all';
