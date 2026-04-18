// 1:1 翻译自 claude-design-test01/components/profile.jsx: ProfilePage
// 对接真实 API：useGetAuthMe → CurrentUserVo
// 四个标签：个人信息 / 账号与安全 / 偏好设置 / 登录设备

import { useGetAuthMe } from '@mb/api-sdk';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { ClaudeIcon, type ClaudeIconName } from '../../components/claude-icon';
import { ChangePasswordForm } from './change-password';
import { ProfileAccount } from './profile-account';
import { ProfileInfo } from './profile-info';
import { ProfilePrefs } from './profile-prefs';
import { ProfileSessions } from './profile-sessions';
import type { ProfileUser } from './types';

// ---- 颜色派生（与 members 页保持一致）----
const PALETTE = ['#5b8def', '#6f42c1', '#1abc9c', '#dc7633', '#16a085', '#e74c3c', '#8e44ad'];

function pickColor(id: number): string {
  return PALETTE[id % PALETTE.length] ?? '#5b8def';
}

function deriveInitials(name: string): string {
  const cjk = name.match(/[\u4e00-\u9fa5]/g);
  if (cjk && cjk.length > 0) return cjk.slice(0, 2).join('');
  const words = name.trim().split(/\s+/);
  return words
    .map((w) => w[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('');
}

// ---- Section 配置 ----
type SectionId = 'info' | 'account' | 'prefs' | 'sessions' | 'change-password';

const SECTIONS: Array<{ id: SectionId; icon: ClaudeIconName; label: string }> = [
  { id: 'info', icon: 'users', label: '个人信息' },
  { id: 'account', icon: 'shield', label: '账号与安全' },
  { id: 'prefs', icon: 'palette', label: '偏好设置' },
  { id: 'sessions', icon: 'globe', label: '登录设备' },
];

// ---- 主页面组件 ----
export function ClaudeProfilePage() {
  const [section, setSection] = useState<SectionId>('info');

  // 读取当前用户
  const { data: authMe, isLoading } = useGetAuthMe();

  // 构建页面用的 ProfileUser shape
  const me: ProfileUser = authMe
    ? {
        userId: authMe.userId,
        username: authMe.username,
        displayName: authMe.username,
        email: null,
        phone: null,
        deptName: '—',
        roleLabel: authMe.isAdmin ? '超级管理员' : authMe.roles.join(', ') || '—',
        isAdmin: authMe.isAdmin,
        initials: deriveInitials(authMe.username),
        color: pickColor(authMe.userId),
      }
    : {
        userId: 0,
        username: '加载中…',
        displayName: '加载中…',
        email: null,
        phone: null,
        deptName: '—',
        roleLabel: '—',
        isAdmin: false,
        initials: '…',
        color: '#888',
      };

  if (isLoading) {
    return (
      <div className="page">
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--fg-subtle)' }}>加载中…</div>
      </div>
    );
  }

  return (
    <div className="page page-enter">
      {/* 面包屑 */}
      <div className="page__crumbs">
        <Link to="/dashboard" className="crumb-link">
          首页
        </Link>
        <ClaudeIcon name="chevron_right" size={12} />
        <span>个人中心</span>
      </div>

      {/* Hero Banner */}
      <div className="profile__hero">
        <div className="profile__hero-avatar" style={{ background: me.color }}>
          {me.initials}
        </div>
        <div className="profile__hero-info">
          <h1 className="profile__hero-name">{me.displayName}</h1>
          <p className="profile__hero-sub">{me.email ?? me.username}</p>
          <div className="profile__hero-chips">
            <span className="profile__hero-chip">
              <ClaudeIcon name="shield" size={11} /> {me.roleLabel}
            </span>
            {me.isAdmin && (
              <span className="profile__hero-chip">
                <ClaudeIcon name="check" size={11} /> 管理员
              </span>
            )}
          </div>
        </div>
        <button type="button" className="btn btn--secondary" onClick={() => setSection('info')}>
          <ClaudeIcon name="edit" size={13} /> 编辑资料
        </button>
      </div>

      {/* Layout: 侧边导航 + 内容区 */}
      <div className="profile__layout">
        {/* 左侧导航 */}
        <nav className="profile__nav">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`profile__nav-item${section === s.id ? ' profile__nav-item--active' : ''}`}
              onClick={() => setSection(s.id)}
            >
              <ClaudeIcon name={s.icon} size={14} /> {s.label}
            </button>
          ))}

          <div className="profile__nav-divider" />

          <button
            type="button"
            className="profile__nav-item"
            onClick={() => setSection('change-password')}
          >
            <ClaudeIcon name="lock" size={14} /> 修改密码
          </button>
        </nav>

        {/* 右侧内容区 */}
        <div>
          {section === 'info' && <ProfileInfo me={me} />}
          {section === 'account' && (
            <ProfileAccount onChangePassword={() => setSection('change-password')} />
          )}
          {section === 'prefs' && <ProfilePrefs />}
          {section === 'sessions' && <ProfileSessions />}
          {section === 'change-password' && (
            <div className="profile__card" style={{ padding: 28 }}>
              <ChangePasswordForm />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
