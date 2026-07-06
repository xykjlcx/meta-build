// 1:1 移植自 claude-design-test01/components/members_dialogs.jsx: MemberDetail
// className / inline style 全部保留 prototype 原样

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import { ClaudeIcon, type ClaudeIconName } from '../../components/claude-icon';
import type { STRINGS } from '../../data/claude-demo-data';

import { buildDeptLabel } from './helpers';
import type { DepartmentWithCount, Lang, Member } from './types';

type T = typeof STRINGS.zh;

interface MemberDetailProps {
  open: boolean;
  onClose: () => void;
  member: Member | null;
  departments: DepartmentWithCount[];
  lang: Lang;
  t: T;
  onEdit: (m: Member) => void;
  onOffboard: (m: Member) => void;
  onToggleStatus: (m: Member) => void;
  onResend: (m: Member) => void;
}

export function MemberDetail({
  open,
  onClose,
  member,
  departments,
  lang,
  t,
  onEdit,
  onOffboard,
  onToggleStatus,
  onResend,
}: MemberDetailProps) {
  const [tab, setTab] = useState<'profile' | 'org' | 'perm' | 'activity'>('profile');
  useEffect(() => {
    if (open) setTab('profile');
  }, [open, member?.id]);
  if (!open || !member) return null;

  const dept = departments.find((d) => d.id === member.dept_id);
  const statusTone =
    member.status === 'active' ? 'success' : member.status === 'pending' ? 'warning' : 'danger';
  const statusLabel =
    member.status === 'active'
      ? t.active
      : member.status === 'pending'
        ? t.pending
        : member.status === 'disabled'
          ? t.disabled
          : t.left;

  // t[member.role] 在 prototype 原样，这里用索引签名 fallback 到 role 字符串
  const tAny = t as unknown as Record<string, string>;
  const roleLabel = tAny[member.role] ?? member.role;

  return createPortal(
    <>
      <div className="fdrawer__mask" onClick={onClose} />
      <aside className="fdrawer" style={{ width: 560 }}>
        <header className="fdrawer__header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="avatar avatar--lg" style={{ background: member.color }}>
              {member.initials}
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 600 }}>
                {lang === 'zh' ? member.name_zh : member.name_en}
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: 'var(--fg-subtle)',
                  marginTop: 2,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <span className={`badge badge--${statusTone} badge--dot`}>{statusLabel}</span>
                <span>·</span>
                <span>{lang === 'zh' ? member.title_zh : member.title_en}</span>
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            <button className="btn btn--ghost btn--sm" onClick={() => onEdit(member)}>
              <ClaudeIcon name="edit" size={12} /> {t.edit}
            </button>
            <button className="btn btn--ghost btn--icon btn--sm" onClick={onClose}>
              <ClaudeIcon name="x" size={14} />
            </button>
          </div>
        </header>

        <div style={{ padding: '0 20px', borderBottom: '1px solid var(--border)' }}>
          <div className="tabs" style={{ marginBottom: 0 }}>
            {(
              [
                { id: 'profile', icon: 'users', zh: '基本信息', en: 'Profile' },
                { id: 'org', icon: 'org', zh: '组织架构', en: 'Organization' },
                { id: 'perm', icon: 'shield', zh: '权限', en: 'Permissions' },
                { id: 'activity', icon: 'activity', zh: '活动日志', en: 'Activity' },
              ] as const
            ).map((tb) => (
              <button
                key={tb.id}
                className={'tabs__btn' + (tab === tb.id ? ' tabs__btn--active' : '')}
                onClick={() => setTab(tb.id)}
              >
                <ClaudeIcon name={tb.icon} size={12} /> {lang === 'zh' ? tb.zh : tb.en}
              </button>
            ))}
          </div>
        </div>

        <div className="fdrawer__body">
          {tab === 'profile' && (
            <div>
              <dl className="kv">
                <dt>{t.email_label}</dt>
                <dd>
                  <a href={`mailto:${member.email}`} style={{ color: 'var(--brand)' }}>
                    {member.email}
                  </a>
                </dd>
                <dt>{t.phone}</dt>
                <dd className="mono">{member.phone || '—'}</dd>
                <dt>{t.employee_no}</dt>
                <dd className="mono">{member.employee_no || '—'}</dd>
                <dt>{t.join_date}</dt>
                <dd className="mono">{member.join_date || '—'}</dd>
                <dt>{t.last_active}</dt>
                <dd>{member.last}</dd>
              </dl>

              <div className="detail-actions">
                {member.status === 'pending' && (
                  <button className="btn btn--secondary" onClick={() => onResend(member)}>
                    <ClaudeIcon name="mail" size={13} /> {t.resend_invite}
                  </button>
                )}
                {member.status !== 'left' && (
                  <button className="btn btn--secondary" onClick={() => onToggleStatus(member)}>
                    <ClaudeIcon
                      name={member.status === 'disabled' ? 'check' : 'lock'}
                      size={13}
                    />
                    {member.status === 'disabled' ? t.enable_account : t.disable_account}
                  </button>
                )}
                {member.status !== 'left' && (
                  <button
                    className="btn btn--secondary"
                    style={{ color: 'var(--danger)' }}
                    onClick={() => onOffboard(member)}
                  >
                    <ClaudeIcon
                      name="user_plus"
                      size={13}
                      style={{ transform: 'rotate(180deg)' }}
                    />{' '}
                    {t.offboard}
                  </button>
                )}
              </div>
            </div>
          )}

          {tab === 'org' && (
            <div>
              <div className="detail-section-label">{t.dept}</div>
              <div className="dept-path">
                {buildDeptLabel(member.dept_id, departments, lang === 'zh' ? 'zh' : 'en') ||
                  (lang === 'zh' ? '未分配' : 'Unassigned')}
              </div>
              {dept && (
                <div className="org-card">
                  <ClaudeIcon name="building" size={14} />
                  <div>
                    <div style={{ fontWeight: 500 }}>
                      {lang === 'zh' ? dept.name_zh : dept.name_en}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>
                      {dept.count} {lang === 'zh' ? '人' : 'members'}
                    </div>
                  </div>
                </div>
              )}

              <div className="detail-section-label" style={{ marginTop: 20 }}>
                {t.reporting_line}
              </div>
              <div className="report-chain">
                <div className="report-chain__item">
                  <ClaudeIcon name="users" size={12} />
                  {lang === 'zh' ? member.name_zh : member.name_en}
                </div>
                <div className="report-chain__line" />
                <div className="report-chain__item">
                  <ClaudeIcon name="shield" size={12} />
                  {lang === 'zh' ? '直属上级:张思远' : 'Manager: Jordan Park'}
                </div>
              </div>
            </div>
          )}

          {tab === 'perm' && (
            <div>
              <div className="detail-section-label">{t.current_role}</div>
              <div className="role-pill">
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 7,
                    background: 'var(--brand-bg)',
                    color: 'var(--brand)',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <ClaudeIcon name="shield" size={13} />
                </div>
                <div>
                  <div style={{ fontWeight: 500 }}>{roleLabel}</div>
                  <div style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>
                    {lang === 'zh' ? '系统预置角色' : 'Built-in role'}
                  </div>
                </div>
              </div>
              <div className="detail-section-label" style={{ marginTop: 20 }}>
                {t.extra_perms}
              </div>
              <div style={{ fontSize: 13, color: 'var(--fg-subtle)', padding: '12px 0' }}>
                {lang === 'zh' ? '暂无附加权限' : 'No extra permissions assigned'}
              </div>
            </div>
          )}

          {tab === 'activity' && (
            <ul className="timeline">
              {(
                [
                  { t: lang === 'zh' ? '登录系统' : 'Signed in', time: '2m', icon: 'key' },
                  { t: lang === 'zh' ? '修改了个人信息' : 'Updated profile', time: '3h', icon: 'edit' },
                  {
                    t: lang === 'zh' ? '提交费用申请 #INV-2041' : 'Submitted expense #INV-2041',
                    time: '1d',
                    icon: 'wallet',
                  },
                  {
                    t: lang === 'zh' ? "加入部门「工程部」" : "Joined 'Engineering'",
                    time: '18d',
                    icon: 'building',
                  },
                  {
                    t: lang === 'zh' ? '账号创建' : 'Account created',
                    time: member.join_date || '—',
                    icon: 'user_plus',
                  },
                ] as Array<{ t: string; time: string; icon: ClaudeIconName }>
              ).map((a, i) => (
                <li key={i} className="timeline__item">
                  <div
                    className="timeline__dot"
                    style={{ background: 'var(--brand-bg)', color: 'var(--brand)' }}
                  >
                    <ClaudeIcon name={a.icon} size={12} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13 }}>{a.t}</div>
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      color: 'var(--fg-subtle)',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    {a.time}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </>,
    document.body,
  );
}
