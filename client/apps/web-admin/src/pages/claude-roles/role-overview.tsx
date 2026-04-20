// RoleOverview —— 从 prototype roles.jsx 290~373 行 1:1 移植

import { ClaudeIcon as Icon } from '../../components/claude-icon';
import type { STRINGS } from '../../data/claude-demo-data';
import { countGranted, countTotalActions, expandGrant } from './helpers';
import type { Lang, Member, PermModule, Role, RoleGrants } from './types';

interface RoleOverviewProps {
  role: Role;
  catalog: PermModule[];
  grants: RoleGrants;
  lang: Lang;
  t: typeof STRINGS.zh;
  members: Member[];
  onEdit: () => void;
}

export function RoleOverview({
  role,
  catalog,
  grants,
  lang,
  t,
  members,
  onEdit,
}: RoleOverviewProps) {
  const granted = countGranted(grants, catalog);
  const totalPerms = countTotalActions(catalog);

  // By-module summary
  const summary = catalog.map((m) => {
    let moduleGranted = 0;
    let moduleTotal = 0;
    for (const f of m.children) {
      moduleTotal += f.actions.length;
      moduleGranted += expandGrant(f.id, grants[f.id], catalog).length;
    }
    return { ...m, moduleGranted, moduleTotal };
  });

  return (
    <div className="overview-grid">
      <div className="card" style={{ padding: 20 }}>
        <div className="card-heading">
          <h3>{t.role_basic}</h3>
          <button type="button" className="btn btn--ghost btn--sm" onClick={onEdit}>
            <Icon name="edit" size={12} /> {lang === 'zh' ? '编辑' : 'Edit'}
          </button>
        </div>
        <dl className="kv">
          <dt>{lang === 'zh' ? '角色名(中)' : 'Name (ZH)'}</dt>
          <dd>{role.name_zh}</dd>
          <dt>{lang === 'zh' ? '角色名(英)' : 'Name (EN)'}</dt>
          <dd>{role.name_en}</dd>
          <dt>{t.role_code}</dt>
          <dd>
            <code className="mono">role_{role.name_en.toLowerCase().replace(/\s+/g, '_')}</code>
          </dd>
          <dt>{t.role_desc}</dt>
          <dd style={{ color: 'var(--fg-muted)' }}>
            {lang === 'zh'
              ? role.id === 1
                ? '拥有全部权限,包括系统配置与角色管理'
                : role.id === 6
                  ? '可审批发票与报销单,查看预算与报表'
                  : '—'
              : role.id === 1
                ? 'All permissions including system configuration'
                : role.id === 6
                  ? 'Can approve invoices and reimbursements, view budgets and reports'
                  : '—'}
          </dd>
          <dt>{t.role_color}</dt>
          <dd>
            <span className="swatch" style={{ background: `var(--${role.tone})` }} /> {role.tone}
          </dd>
          <dt>{t.role_enabled}</dt>
          <dd>
            <span className="badge badge--success">{lang === 'zh' ? '启用' : 'Active'}</span>
          </dd>
        </dl>
      </div>

      <div className="card" style={{ padding: 20 }}>
        <div className="card-heading">
          <h3>{lang === 'zh' ? '权限覆盖' : 'Permission coverage'}</h3>
          <span
            style={{ fontSize: 12, color: 'var(--fg-muted)', fontFamily: 'var(--font-mono)' }}
          >
            {granted} / {totalPerms}
          </span>
        </div>
        <div className="coverage-list">
          {summary.map((m) => {
            const pct = m.moduleTotal ? Math.round((m.moduleGranted / m.moduleTotal) * 100) : 0;
            return (
              <div key={m.id} className="coverage-row">
                <div className="coverage-row__icon">
                  <Icon name={m.icon as never} size={14} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="coverage-row__top">
                    <span>{lang === 'zh' ? m.name_zh : m.name_en}</span>
                    <span className="mono" style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>
                      {m.moduleGranted}/{m.moduleTotal}
                    </span>
                  </div>
                  <div className="coverage-row__bar">
                    <div
                      className="coverage-row__fill"
                      style={{
                        width: `${pct}%`,
                        background:
                          pct === 100
                            ? 'var(--success)'
                            : pct === 0
                              ? 'var(--fg-subtle)'
                              : 'var(--brand)',
                        opacity: pct === 0 ? 0.25 : 1,
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card" style={{ padding: 20, gridColumn: 'span 2' }}>
        <div className="card-heading">
          <h3>
            {t.role_members} · {role.assigned}
          </h3>
          <button type="button" className="btn btn--ghost btn--sm">
            <Icon name="plus" size={12} /> {t.assign_member}
          </button>
        </div>
        <div className="member-chips">
          {members.slice(0, 10).map((m) => (
            <div key={m.id} className="member-chip">
              <div className="avatar avatar--sm" style={{ background: m.color }}>
                {m.initials}
              </div>
              <div>
                <div>{lang === 'zh' ? m.name_zh : m.name_en}</div>
                <div style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>
                  {lang === 'zh' ? m.dept_zh : m.dept_en}
                </div>
              </div>
            </div>
          ))}
          {role.assigned > 10 && (
            <div className="member-chip member-chip--more">+{role.assigned - 10}</div>
          )}
        </div>
      </div>
    </div>
  );
}
