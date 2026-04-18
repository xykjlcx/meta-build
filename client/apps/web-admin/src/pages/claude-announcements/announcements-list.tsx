// 公告列表页 — 从 prototype announcements_list.jsx AnnouncementsList 1:1 移植
// className / inline style / 交互逻辑严格对齐

import { useEffect, useMemo, useState } from 'react';
import { ClaudeIcon as Icon } from '../../components/claude-icon';
import type { ClaudeIconName } from '../../components/claude-icon';
import { CATEGORIES, PRIORITIES, STATUSES } from './constants';
import {
  authorColor,
  authorInitials,
  fmtDate,
  getCategory,
  getPriority,
  getStatus,
} from './helpers';
import type { AnnItem } from './types';

interface Props {
  list: AnnItem[];
  loading?: boolean;
  onView: (id: number) => void;
  onCreate: () => void;
  onEdit: (id: number) => void;
  onDelete: (id: number) => void;
  onDuplicate: (id: number) => void;
  onTogglePin: (id: number) => void;
  onPublish: (id: number) => void;
  onRevoke: (id: number) => void;
  onBatchDelete: (ids: number[]) => void;
}

export function AnnouncementsList({
  list,
  loading,
  onView,
  onCreate,
  onEdit,
  onDelete,
  onDuplicate,
  onTogglePin,
  onPublish,
  onRevoke,
  onBatchDelete,
}: Props) {
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [prioFilter, setPrioFilter] = useState('all');
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [rowMenu, setRowMenu] = useState<number | null>(null);

  // 点击其他区域关闭 row menu
  useEffect(() => {
    if (rowMenu == null) return;
    const close = () => setRowMenu(null);
    const t = window.setTimeout(() => window.addEventListener('click', close, { once: true }), 0);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('click', close);
    };
  }, [rowMenu]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: list.length };
    for (const s of STATUSES) {
      c[s.id] = list.filter((a) => a.status === s.id).length;
    }
    return c;
  }, [list]);

  const filtered = useMemo(() => {
    return list
      .filter((a) => {
        if (tab !== 'all' && a.status !== tab) return false;
        if (catFilter !== 'all' && a.category !== catFilter) return false;
        if (prioFilter !== 'all' && a.priority !== prioFilter) return false;
        if (query) {
          const q = query.toLowerCase();
          if (!`${a.title} ${a.summary} ${String(a.id)}`.toLowerCase().includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return (b.published_at ?? b.scheduled_at ?? '').localeCompare(
          a.published_at ?? a.scheduled_at ?? '',
        );
      });
  }, [list, tab, query, catFilter, prioFilter]);

  const stats = useMemo(() => {
    const now = new Date();
    const thisMonth = now.toISOString().slice(0, 7);
    const published = list.filter((a) => a.status === 'published');
    return {
      total: list.length,
      this_month: published.filter((a) => (a.published_at ?? '').startsWith(thisMonth)).length,
      drafts: counts.draft ?? 0,
      avg_read_rate: published.length
        ? Math.round(
            (published.reduce(
              (acc, a) => acc + (a.stats.total_targets ? a.stats.reads / a.stats.total_targets : 0),
              0,
            ) /
              published.length) *
              100,
          )
        : 0,
    };
  }, [list, counts]);

  const toggleSel = (id: number) => {
    const s = new Set(selected);
    s.has(id) ? s.delete(id) : s.add(id);
    setSelected(s);
  };

  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map((a) => a.id)));
  };

  return (
    <div className="page page-enter">
      <div className="page__crumbs">
        <span>消息通知</span>
        <Icon name="chevron_right" size={12} />
        <span>公告管理</span>
      </div>
      <div className="page__header">
        <div>
          <h1 className="page__title">公告管理</h1>
          <p className="page__desc">撰写、排期和追踪发送给员工的全员公告</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn--secondary" type="button">
            <Icon name="download" size={13} /> 导出
          </button>
          <button className="btn btn--primary" type="button" onClick={onCreate}>
            <Icon name="plus" size={13} /> 发布公告
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-4" style={{ marginBottom: 16 }}>
        <div className="stat">
          <div className="stat__label">
            <Icon name="msg" size={13} /> 公告总数
          </div>
          <div className="stat__value">{loading ? '…' : stats.total}</div>
        </div>
        <div className="stat">
          <div className="stat__label">
            <Icon name="trend_up" size={13} /> 本月发布
          </div>
          <div className="stat__value">{loading ? '…' : stats.this_month}</div>
        </div>
        <div className="stat">
          <div className="stat__label">
            <Icon name="edit" size={13} /> 草稿
          </div>
          <div
            className="stat__value"
            style={{ color: stats.drafts > 0 ? 'var(--warning)' : undefined }}
          >
            {loading ? '…' : stats.drafts}
          </div>
        </div>
        <div className="stat">
          <div className="stat__label">
            <Icon name="eye" size={13} /> 平均阅读率
          </div>
          <div className="stat__value">
            {loading ? '…' : stats.avg_read_rate}
            <span style={{ fontSize: 16, color: 'var(--fg-subtle)', fontWeight: 400 }}>%</span>
          </div>
        </div>
      </div>

      <div className="card">
        {/* Tabs */}
        <div className="ann-tabs">
          <button
            type="button"
            className={`ann-tab${tab === 'all' ? ' ann-tab--active' : ''}`}
            onClick={() => setTab('all')}
          >
            全部 <span className="ann-tab__count">{counts.all}</span>
          </button>
          {STATUSES.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`ann-tab${tab === s.id ? ' ann-tab--active' : ''}`}
              onClick={() => setTab(s.id)}
            >
              <span className={`dot dot--${s.tone}`} />
              {s.zh}
              <span className="ann-tab__count">{counts[s.id] ?? 0}</span>
            </button>
          ))}
        </div>

        {/* Toolbar */}
        <div className="ann-toolbar">
          {selected.size > 0 ? (
            <>
              <div style={{ fontSize: 13, color: 'var(--fg-muted)' }}>
                已选中 {selected.size} 项
              </div>
              <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
                <button className="btn btn--secondary btn--sm" type="button">
                  <Icon name="download" size={12} /> 导出
                </button>
                <button
                  className="btn btn--secondary btn--sm"
                  type="button"
                  style={{ color: 'var(--danger)' }}
                  onClick={() => {
                    if (!window.confirm(`删除选中的 ${selected.size} 项?`)) return;
                    onBatchDelete(Array.from(selected));
                    setSelected(new Set());
                  }}
                >
                  <Icon name="trash" size={12} /> 删除
                </button>
                <button
                  className="btn btn--ghost btn--sm"
                  type="button"
                  onClick={() => setSelected(new Set())}
                >
                  <Icon name="x" size={12} />
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="input-wrap" style={{ flex: 1, minWidth: 240, maxWidth: 340 }}>
                <Icon name="search" />
                <input
                  className="input input--with-icon"
                  style={{ width: '100%' }}
                  placeholder="搜索标题或编号…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <select
                className="select"
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
              >
                <option value="all">全部分类</option>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.zh}
                  </option>
                ))}
              </select>
              <select
                className="select"
                value={prioFilter}
                onChange={(e) => setPrioFilter(e.target.value)}
              >
                <option value="all">全部优先级</option>
                {PRIORITIES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.zh}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>

        {/* Table */}
        <div style={{ overflow: 'auto' }}>
          <table className="table ann-table">
            <thead>
              <tr>
                <th style={{ width: 36 }}>
                  {/* biome-ignore lint/a11y/useSemanticElements: custom styled checkbox div per prototype design */}
                  <div
                    role="button"
                    tabIndex={0}
                    className={`checkbox${
                      selected.size > 0 && selected.size === filtered.length
                        ? ' checkbox--checked'
                        : selected.size > 0
                          ? ' checkbox--indeterminate'
                          : ''
                    }`}
                    onClick={toggleAll}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && toggleAll()}
                  >
                    {selected.size > 0 && selected.size === filtered.length && (
                      <Icon name="check" size={10} style={{ color: 'white' }} />
                    )}
                    {selected.size > 0 && selected.size < filtered.length && (
                      <span className="tri-check__dash" />
                    )}
                  </div>
                </th>
                <th style={{ minWidth: 320 }}>标题</th>
                <th style={{ width: 90 }}>分类</th>
                <th style={{ width: 90 }}>优先级</th>
                <th style={{ width: 150 }}>阅读情况</th>
                <th style={{ width: 140 }}>发布时间</th>
                <th style={{ width: 100 }}>状态</th>
                <th style={{ width: 120, textAlign: 'right' }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td
                    colSpan={8}
                    style={{ padding: 48, textAlign: 'center', color: 'var(--fg-subtle)' }}
                  >
                    加载中…
                  </td>
                </tr>
              )}
              {!loading &&
                filtered.map((a) => {
                  const cat = getCategory(a.category);
                  const prio = getPriority(a.priority);
                  const st = getStatus(a.status);
                  const readRate = a.stats.total_targets
                    ? Math.round((a.stats.reads / a.stats.total_targets) * 100)
                    : 0;

                  return (
                    <tr
                      key={a.id}
                      className={`ann-row${selected.has(a.id) ? ' ann-row--selected' : ''}`}
                    >
                      <td
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => e.stopPropagation()}
                      >
                        {/* biome-ignore lint/a11y/useSemanticElements: custom styled checkbox div per prototype design */}
                        <div
                          role="button"
                          tabIndex={0}
                          className={`checkbox${selected.has(a.id) ? ' checkbox--checked' : ''}`}
                          onClick={() => toggleSel(a.id)}
                          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && toggleSel(a.id)}
                        >
                          {selected.has(a.id) && (
                            <Icon name="check" size={10} style={{ color: 'white' }} />
                          )}
                        </div>
                      </td>
                      <td
                        onClick={() => onView(a.id)}
                        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onView(a.id)}
                        style={{ cursor: 'pointer' }}
                      >
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                          <div
                            className="ann-cover"
                            style={{ background: a.cover_tone, color: '#fff' }}
                          >
                            <Icon name={cat.icon as ClaudeIconName} size={14} />
                          </div>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                flexWrap: 'wrap',
                              }}
                            >
                              {a.pinned && (
                                <span className="ann-pin" title="已置顶">
                                  <Icon name="bookmark" size={11} />
                                </span>
                              )}
                              <span style={{ fontWeight: 500, fontSize: 14 }}>{a.title}</span>
                            </div>
                            {a.summary && (
                              <div
                                style={{
                                  fontSize: 12,
                                  color: 'var(--fg-subtle)',
                                  marginTop: 3,
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  display: '-webkit-box',
                                  WebkitLineClamp: 1,
                                  WebkitBoxOrient: 'vertical',
                                }}
                              >
                                {a.summary}
                              </div>
                            )}
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 8,
                                marginTop: 6,
                                fontSize: 11,
                                color: 'var(--fg-subtle)',
                              }}
                            >
                              <span className="mono">#{a.id}</span>
                              <span>·</span>
                              <div
                                className="avatar avatar--sm"
                                style={{ background: authorColor(a.author) }}
                              >
                                {authorInitials(a.author)}
                              </div>
                              <span>{a.author}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`badge badge--${cat.tone}`}>
                          <Icon name={cat.icon as ClaudeIconName} size={10} />
                          {cat.zh}
                        </span>
                      </td>
                      <td>
                        <span className={`prio prio--${prio.tone}`}>
                          <span className="prio__dot" />
                          {prio.zh}
                        </span>
                      </td>
                      <td>
                        {a.status === 'published' ? (
                          <div>
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                fontSize: 12,
                                marginBottom: 4,
                              }}
                            >
                              <span className="mono">
                                {a.stats.reads} / {a.stats.total_targets}
                              </span>
                              <span
                                className="mono"
                                style={{ color: 'var(--brand)', fontWeight: 500 }}
                              >
                                {readRate}%
                              </span>
                            </div>
                            <div className="coverage-row__bar">
                              <div
                                className="coverage-row__fill"
                                style={{
                                  width: `${readRate}%`,
                                  background:
                                    readRate > 70
                                      ? 'var(--success)'
                                      : readRate > 40
                                        ? 'var(--warning)'
                                        : 'var(--danger)',
                                }}
                              />
                            </div>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--fg-subtle)', fontSize: 12 }}>—</span>
                        )}
                      </td>
                      <td
                        style={{
                          fontSize: 12,
                          fontFamily: 'var(--font-mono)',
                          color: 'var(--fg-muted)',
                        }}
                      >
                        {a.status === 'published' ? (
                          fmtDate(a.published_at)
                        ) : a.scheduled_at ? (
                          <span style={{ color: 'var(--info)' }}>
                            <Icon name="bell" size={10} /> {fmtDate(a.scheduled_at)}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <span className={`badge badge--${st.tone} badge--dot`}>{st.zh}</span>
                      </td>
                      <td
                        style={{
                          textAlign: 'right',
                          whiteSpace: 'nowrap',
                          position: 'relative',
                        }}
                      >
                        <button
                          className="btn btn--ghost btn--sm"
                          type="button"
                          onClick={() => onView(a.id)}
                          title="查看"
                        >
                          <Icon name="eye" size={12} />
                        </button>
                        <button
                          className="btn btn--ghost btn--sm"
                          type="button"
                          onClick={() => onEdit(a.id)}
                          title="编辑"
                          style={{ color: 'var(--brand)' }}
                        >
                          <Icon name="edit" size={12} />
                        </button>
                        <button
                          className="btn btn--ghost btn--sm btn--icon"
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setRowMenu(rowMenu === a.id ? null : a.id);
                          }}
                        >
                          <Icon name="dots" size={13} />
                        </button>
                        {rowMenu === a.id && (
                          <div
                            className="row-menu"
                            onClick={(e) => e.stopPropagation()}
                            onKeyDown={(e) => e.stopPropagation()}
                          >
                            <button
                              className="row-menu__item"
                              type="button"
                              onClick={() => {
                                onTogglePin(a.id);
                                setRowMenu(null);
                              }}
                            >
                              <Icon name="bookmark" size={12} />
                              {a.pinned ? '取消置顶' : '置顶'}
                            </button>
                            <button
                              className="row-menu__item"
                              type="button"
                              onClick={() => {
                                onDuplicate(a.id);
                                setRowMenu(null);
                              }}
                            >
                              <Icon name="copy" size={12} /> 复制
                            </button>
                            {a.status === 'draft' && (
                              <button
                                className="row-menu__item"
                                type="button"
                                onClick={() => {
                                  onPublish(a.id);
                                  setRowMenu(null);
                                }}
                              >
                                <Icon name="send" size={12} /> 发布
                              </button>
                            )}
                            {a.status === 'published' && (
                              <button
                                className="row-menu__item"
                                type="button"
                                onClick={() => {
                                  onRevoke(a.id);
                                  setRowMenu(null);
                                }}
                              >
                                <Icon name="inbox" size={12} /> 撤回
                              </button>
                            )}
                            <div className="row-menu__divider" />
                            <button
                              className="row-menu__item row-menu__item--danger"
                              type="button"
                              onClick={() => {
                                onDelete(a.id);
                                setRowMenu(null);
                              }}
                            >
                              <Icon name="trash" size={12} /> 删除
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    style={{ padding: 48, textAlign: 'center', color: 'var(--fg-subtle)' }}
                  >
                    <Icon name="inbox" size={28} />
                    <div style={{ marginTop: 8, fontSize: 13 }}>没有匹配的公告</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '10px 20px',
            borderTop: '1px solid var(--border)',
            fontSize: 12,
            color: 'var(--fg-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>共 {filtered.length} 条</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button className="btn btn--ghost btn--sm btn--icon" type="button" disabled>
              <Icon name="chevron_left" size={12} />
            </button>
            <span className="mono" style={{ padding: '0 8px' }}>
              1 / 1
            </span>
            <button className="btn btn--ghost btn--sm btn--icon" type="button" disabled>
              <Icon name="chevron_right" size={12} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
