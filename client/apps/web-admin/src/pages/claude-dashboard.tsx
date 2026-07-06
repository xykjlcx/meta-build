// 1:1 翻译自 claude-design-test01/components/dashboard.jsx
// 原则：className / inline style 全部保留 prototype 原样，只做必要的 TS 类型和 window.* 去依赖改动

import { useNavigate } from '@tanstack/react-router';
import { useMemo } from 'react';
import type { CSSProperties } from 'react';

import { useGetDept, useGetUser } from '@mb/api-sdk';
import type { DeptVo } from '@mb/api-sdk';

import { ClaudeIcon, type ClaudeIconName } from '../components/claude-icon';
import { STRINGS } from '../data/claude-demo-data';

// ---------------- MiniSparkline ----------------
interface MiniSparklineProps {
  points?: number[];
  color?: string;
  w?: number;
  h?: number;
}

function MiniSparkline({ points = [], color = 'var(--brand)', w = 100, h = 32 }: MiniSparklineProps) {
  if (!points.length) return null;
  const max = Math.max(...points),
    min = Math.min(...points);
  const span = max - min || 1;
  const step = w / (points.length - 1);
  const pts = points.map((p, i) => `${i * step},${h - ((p - min) / span) * h}`).join(' ');
  const area = `0,${h} ${pts} ${w},${h}`;
  return (
    <svg width={w} height={h} style={{ display: 'block' }}>
      <defs>
        <linearGradient id="spark-g" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={area} fill="url(#spark-g)" />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

// ---------------- StatCard ----------------
interface StatCardProps {
  label: string;
  icon: ClaudeIconName;
  value: string;
  delta: string;
  up: boolean;
  sub: string;
  points: number[];
  color: string;
}

function StatCard({ label, icon, value, delta, up, sub, points, color }: StatCardProps) {
  return (
    <div className="stat">
      <div className="stat__label">
        <ClaudeIcon name={icon} size={13} /> {label}
      </div>
      <div className="stat__value">{value}</div>
      <div className="stat__delta" style={{ color: up ? 'var(--success)' : 'var(--danger)' }}>
        <ClaudeIcon name={up ? 'arrow_up' : 'arrow_down'} size={12} />
        {delta}
        <span style={{ color: 'var(--fg-subtle)', marginLeft: 4, fontWeight: 400 }}>{sub}</span>
      </div>
      <div className="stat__spark">
        <MiniSparkline points={points} color={color} />
      </div>
    </div>
  );
}

// ---------------- BarChart ----------------
interface BarChartItem {
  name_zh: string;
  name_en: string;
  v: number;
}

type Lang = 'zh' | 'en';

interface BarChartProps {
  data: BarChartItem[];
  lang: Lang;
}

function BarChart({ data, lang }: BarChartProps) {
  const max = Math.max(...data.map((d) => d.v));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {data.map((d, i) => (
        <div
          key={i}
          style={{ display: 'grid', gridTemplateColumns: '120px 1fr 40px', gap: 12, alignItems: 'center' }}
        >
          <span
            style={{
              fontSize: 12,
              color: 'var(--fg-muted)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {lang === 'zh' ? d.name_zh : d.name_en}
          </span>
          <div
            style={{
              height: 8,
              background: 'var(--bg-sunken)',
              borderRadius: 999,
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            <div
              style={{
                width: `${(d.v / max) * 100}%`,
                height: '100%',
                background: `linear-gradient(90deg, var(--brand), color-mix(in oklch, var(--brand), transparent 40%))`,
                borderRadius: 999,
                transition: 'width 800ms var(--ease-out)',
              }}
            />
          </div>
          <span
            style={{
              fontSize: 12,
              fontVariantNumeric: 'tabular-nums',
              color: 'var(--fg)',
              textAlign: 'right',
            }}
          >
            {d.v}
          </span>
        </div>
      ))}
    </div>
  );
}

// ---------------- LineChart ----------------
interface LineChartProps {
  points?: number[];
  labels?: string[];
}

function LineChart({ points = [], labels = [] }: LineChartProps) {
  const w = 600,
    h = 180,
    pad = 24;
  const max = Math.max(...points),
    min = 0;
  const span = max - min || 1;
  const step = (w - pad * 2) / (points.length - 1);
  const coords = points.map((p, i) => [pad + i * step, h - pad - ((p - min) / span) * (h - pad * 2)] as [number, number]);
  const poly = coords.map((c) => c.join(',')).join(' ');
  const area = `${pad},${h - pad} ${poly} ${w - pad},${h - pad}`;
  const gridY = [0, 0.25, 0.5, 0.75, 1].map((f) => pad + f * (h - pad * 2));
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} style={{ display: 'block' }}>
      <defs>
        <linearGradient id="line-g" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.22" />
          <stop offset="100%" stopColor="var(--brand)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {gridY.map((y, i) => (
        <line key={i} x1={pad} x2={w - pad} y1={y} y2={y} stroke="var(--border)" strokeDasharray="2 4" />
      ))}
      <polygon points={area} fill="url(#line-g)" />
      <polyline points={poly} fill="none" stroke="var(--brand)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {coords.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3" fill="var(--surface)" stroke="var(--brand)" strokeWidth="2" />
      ))}
      {labels.map((l, i) => (
        <text key={i} x={pad + i * step} y={h - 4} textAnchor="middle" fontSize="10" fill="var(--fg-subtle)">
          {l}
        </text>
      ))}
    </svg>
  );
}

// ---------------- DashboardPage ----------------
// 硬编码 zh，暂不接 i18next 切换（按任务说明）
const lang: Lang = 'zh';
const t = STRINGS[lang];

type ActivityFeedEntry = readonly [string, string, number, string];

type QuickActionTone = 'brand' | 'info' | 'warning';

interface QuickAction {
  icon: ClaudeIconName;
  label: string;
  desc: string;
  tone: QuickActionTone;
}

/** 递归压平 DeptVo 树为数组 */
function flattenDeptTree(tree: DeptVo[]): DeptVo[] {
  const result: DeptVo[] = [];
  const walk = (nodes: DeptVo[]) => {
    for (const node of nodes) {
      result.push(node);
      if (node.children.length) walk(node.children);
    }
  };
  walk(tree);
  return result;
}

export function ClaudeDashboardPage() {
  const navigate = useNavigate();

  // 真实 API：部门树 + 用户总数
  const { data: deptTree } = useGetDept();
  const { data: userPage } = useGetUser({ page: 1, size: 1 });

  const flatDepts = useMemo(() => flattenDeptTree(deptTree ?? []), [deptTree]);

  // 用于 BarChart 的部门列表：找根节点的直属子部门
  // count 字段 API 无直接提供，用 sortOrder 占位保证 bar 有可见宽度
  const deptChartData = useMemo((): BarChartItem[] => {
    const root = flatDepts.find((d) => d.parentId === null);
    if (!root) return [];
    return flatDepts
      .filter((d) => d.parentId === root.id)
      .map((d) => ({ name_zh: d.name, name_en: d.name, v: d.sortOrder || 1 }));
  }, [flatDepts]);

  const onNavigate = (page: string) => {
    // members 路由已合并到 /system/members（原 users + depts 合一）
    if (page === 'members') {
      void navigate({ to: '/system/members' });
      return;
    }
    // eslint-disable-next-line no-console
    console.info('[claude-dashboard] onNavigate', page);
  };

  // 用 API 返回的 totalElements 展示总成员数，fallback 到加载中占位
  const totalMembers = userPage?.totalElements ?? null;

  const stats: StatCardProps[] = [
    {
      label: t.total_members,
      icon: 'users',
      value: totalMembers !== null ? String(totalMembers) : '…',
      delta: '+12',
      up: true,
      sub: t.vs_last_week,
      points: [40, 42, 41, 48, 55, 60, 68, 72, 80, 95, 108, 116, 120, 128],
      color: 'var(--brand)',
    },
    {
      label: t.active_today,
      icon: 'activity',
      value: '97',
      delta: '+4%',
      up: true,
      sub: t.vs_last_week,
      points: [60, 62, 70, 68, 72, 75, 80, 78, 82, 88, 85, 92, 94, 97],
      color: 'var(--success)',
    },
    {
      label: t.pending_invites,
      icon: 'mail',
      value: '14',
      delta: '-3',
      up: false,
      sub: t.vs_last_week,
      points: [22, 21, 23, 20, 18, 19, 17, 16, 18, 15, 17, 14, 14, 14],
      color: 'var(--warning)',
    },
    {
      label: t.storage_used,
      icon: 'cloud',
      value: '412 GB',
      delta: '+8%',
      up: true,
      sub: t.vs_last_month,
      points: [210, 240, 260, 280, 295, 310, 330, 350, 370, 380, 395, 402, 408, 412],
      color: 'var(--info)',
    },
  ];

  const depts = deptChartData;

  const growthPoints = [52, 58, 65, 72, 78, 88, 95, 104, 112, 120, 125, 128];
  const growthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // STRINGS 里的 activity_feed 是字面量 (string | number)[][]；收敛到精确元组类型
  const activityFeed = t.activity_feed as unknown as ReadonlyArray<ActivityFeedEntry>;

  const quickActions: QuickAction[] = [
    {
      icon: 'user_plus',
      label: t.onboard_flow,
      desc: lang === 'zh' ? '批量导入 · 自动分配' : 'Bulk import · auto-assign',
      tone: 'brand',
    },
    {
      icon: 'shield',
      label: t.assign_roles,
      desc: lang === 'zh' ? '基于角色模板' : 'From role templates',
      tone: 'info',
    },
    {
      icon: 'eye',
      label: t.review_audit,
      desc: lang === 'zh' ? '最近 14 条待审' : '14 new events to review',
      tone: 'warning',
    },
  ];

  const avatarColors = ['#D97757', '#5b8def', '#6f42c1', '#1abc9c', '#e67e22'];

  return (
    <div className="page page-enter">
      <div className="page__crumbs">
        <span>{t.org_structure}</span>
        <ClaudeIcon name="chevron_right" size={12} />
        <span>{t.overview}</span>
      </div>
      <div className="page__header">
        <div>
          <h1 className="page__title">{t.page_overview}</h1>
          <p className="page__desc">{t.page_overview_desc}</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn--secondary">
            <ClaudeIcon name="download" size={14} /> {lang === 'zh' ? '导出报表' : 'Export'}
          </button>
          <button type="button" className="btn btn--primary" onClick={() => onNavigate('members')}>
            <ClaudeIcon name="user_plus" size={14} /> {t.invite}
          </button>
        </div>
      </div>

      <div className="grid grid-4" style={{ marginBottom: 16 }}>
        {stats.map((s, i) => (
          <StatCard key={i} {...s} />
        ))}
      </div>

      <div className="grid" style={{ gridTemplateColumns: '2fr 1fr', marginBottom: 16 }}>
        <div className="card">
          <div className="card__header">
            <div>
              <h3 className="card__title">{t.growth}</h3>
              <p className="card__subtitle">{lang === 'zh' ? '过去 12 个月' : 'Last 12 months'}</p>
            </div>
            <div className="segmented">
              <button type="button" className="segmented__btn segmented__btn--active">
                {lang === 'zh' ? '月' : 'Month'}
              </button>
              <button type="button" className="segmented__btn">
                {lang === 'zh' ? '季' : 'Quarter'}
              </button>
              <button type="button" className="segmented__btn">
                {lang === 'zh' ? '年' : 'Year'}
              </button>
            </div>
          </div>
          <div className="card__body">
            <LineChart points={growthPoints} labels={growthLabels} />
          </div>
        </div>

        <div className="card">
          <div className="card__header">
            <h3 className="card__title">{t.dept_distribution}</h3>
            <button type="button" className="btn btn--ghost btn--sm">
              {t.view_all}
            </button>
          </div>
          <div className="card__body">
            <BarChart data={depts} lang={lang} />
          </div>
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="card">
          <div className="card__header">
            <h3 className="card__title">{t.recent_activity}</h3>
            <button type="button" className="btn btn--ghost btn--sm">
              {t.view_all}
            </button>
          </div>
          <div className="card__body" style={{ padding: 0 }}>
            {activityFeed.map(([name, action, n, unit], i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '12px 20px',
                  borderTop: i === 0 ? 'none' : '1px solid var(--border)',
                }}
              >
                <div className="avatar" style={{ background: avatarColors[i % 5] }}>
                  {name
                    .split(' ')
                    .map((p) => p[0])
                    .slice(0, 2)
                    .join('')}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13 }}>
                    <strong style={{ fontWeight: 600 }}>{name}</strong>
                    <span style={{ color: 'var(--fg-muted)' }}> {action}</span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 2 }}>
                    {n}
                    {unit === 'min' ? t.mins_ago : unit === 'hour' ? t.hours_ago : t.days_ago}
                  </div>
                </div>
                <ClaudeIcon name="chevron_right" size={14} style={{ color: 'var(--fg-faint)' }} />
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card__header">
            <h3 className="card__title">{t.quick_actions}</h3>
          </div>
          <div className="card__body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {quickActions.map((a, i) => {
              const baseStyle: CSSProperties = {
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '12px 14px',
                borderRadius: 10,
                background: 'var(--bg-sunken)',
                border: '1px solid transparent',
                textAlign: 'left',
                width: '100%',
                transition: 'all var(--dur-fast)',
                cursor: 'pointer',
              };
              return (
                <button
                  type="button"
                  key={i}
                  style={baseStyle}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-strong)';
                    e.currentTarget.style.background = 'var(--surface)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'transparent';
                    e.currentTarget.style.background = 'var(--bg-sunken)';
                  }}
                >
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      background: `var(--${a.tone}-bg)`,
                      color: `var(--${a.tone})`,
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <ClaudeIcon name={a.icon} size={16} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500, fontSize: 13 }}>{a.label}</div>
                    <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 2 }}>{a.desc}</div>
                  </div>
                  <ClaudeIcon name="chevron_right" size={14} style={{ color: 'var(--fg-faint)' }} />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
