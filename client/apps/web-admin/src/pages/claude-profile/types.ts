// profile 页面内部类型

export interface ProfileUser {
  userId: number;
  username: string;
  displayName: string;
  email: string | null;
  phone: string | null;
  deptName: string;
  roleLabel: string;
  isAdmin: boolean;
  initials: string;
  color: string;
}
