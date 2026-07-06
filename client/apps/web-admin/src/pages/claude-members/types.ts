// 1:1 移植自 claude-design-test01/components/members.jsx + members_dialogs.jsx
// 类型定义（原 JSX 没有 type，从 DATA 反推 + 运行时用到的字段）

export type MemberStatus = 'active' | 'pending' | 'disabled' | 'left';
export type MemberRole = 'super_admin' | 'admin' | 'member' | 'finance' | 'hr';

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
  role_id?: number;
  role: MemberRole | string;
  title_zh: string;
  title_en: string;
  employee_no: string;
  join_date: string;
  status: MemberStatus | string;
  last: string;
  // Off-board 扩展字段（handleOffboardConfirm 会写入）
  off_reason?: string;
  off_date?: string;
  off_note?: string;
}

export interface Department {
  id: string;
  name_zh: string;
  name_en: string;
  count: number;
  depth: number;
  parent: string | null;
  leader_id: number | null;
}

export type DepartmentWithCount = Department & { count: number };

export type Lang = 'zh' | 'en';

export interface ToastState {
  text: string;
  tone: 'brand' | 'success' | 'warning' | 'danger' | 'info';
  id: number;
}

export interface ContextMenuState {
  id: string | number;
  x: number;
  y: number;
}

export interface ConfirmDialogState {
  open: boolean;
  title?: string;
  message?: string;
  confirmLabel?: string;
  confirmTone?: 'brand' | 'danger';
  icon?: string;
  onConfirm?: () => void;
}

export interface OffboardPayload {
  reason: string;
  effective: string;
  note: string;
}
