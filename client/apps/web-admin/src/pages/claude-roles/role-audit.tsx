// RoleActivity (审计时间线) —— 从 prototype roles.jsx 549~577 行 1:1 移植
// 原 prototype 函数名 RoleActivity,文件改名 role-audit 以对齐任务要求

import { ClaudeIcon as Icon } from '../../components/claude-icon';
import type { STRINGS } from '../../data/claude-demo-data';
import type { Lang, Role } from './types';

interface RoleAuditProps {
  role: Role;
  lang: Lang;
  t: typeof STRINGS.zh;
}

interface AuditEvent {
  who: string;
  whoEn: string;
  color: string;
  action_zh: string;
  action_en: string;
  when: string;
  whenEn: string;
  tone: 'brand' | 'success' | 'danger' | 'info';
  icon: 'user_plus' | 'plus' | 'x' | 'shield';
}

export function RoleAudit({ role: _role, lang, t: _t }: RoleAuditProps) {
  const events: AuditEvent[] = [
    {
      who: '李长昕',
      whoEn: 'Leah Chen',
      color: '#D97757',
      action_zh: '授予 王小明 此角色',
      action_en: 'Granted this role to Miles Wang',
      when: '2 小时前',
      whenEn: '2h ago',
      tone: 'brand',
      icon: 'user_plus',
    },
    {
      who: '陈雨桐',
      whoEn: 'Priya Sharma',
      color: '#1abc9c',
      action_zh: '新增权限 发票·审批',
      action_en: 'Added permission: Invoice · Approve',
      when: '昨天',
      whenEn: 'Yesterday',
      tone: 'success',
      icon: 'plus',
    },
    {
      who: '李长昕',
      whoEn: 'Leah Chen',
      color: '#D97757',
      action_zh: '移除权限 成员·删除',
      action_en: 'Removed permission: Members · Delete',
      when: '3 天前',
      whenEn: '3d ago',
      tone: 'danger',
      icon: 'x',
    },
    {
      who: '系统',
      whoEn: 'System',
      color: '#8e8e93',
      action_zh: '角色创建',
      action_en: 'Role created',
      when: '2026-01-12',
      whenEn: '2026-01-12',
      tone: 'info',
      icon: 'shield',
    },
  ];

  return (
    <div className="card" style={{ padding: '4px 0' }}>
      <ul className="timeline">
        {events.map((e, i) => (
          <li key={i} className="timeline__item">
            <div
              className="timeline__dot"
              style={{ background: `var(--${e.tone}-bg)`, color: `var(--${e.tone})` }}
            >
              <Icon name={e.icon} size={11} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div className="avatar avatar--sm" style={{ background: e.color }}>
                  {(lang === 'zh' ? e.who : e.whoEn)
                    .split(' ')
                    .map((x) => x[0])
                    .slice(0, 2)
                    .join('')}
                </div>
                <span style={{ fontWeight: 500, fontSize: 13 }}>
                  {lang === 'zh' ? e.who : e.whoEn}
                </span>
                <span style={{ color: 'var(--fg-muted)', fontSize: 13 }}>
                  {lang === 'zh' ? e.action_zh : e.action_en}
                </span>
              </div>
            </div>
            <div style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>
              {lang === 'zh' ? e.when : e.whenEn}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
