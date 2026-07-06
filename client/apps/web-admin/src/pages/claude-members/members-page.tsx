// 1:1 翻译自 claude-design-test01/components/members.jsx: MembersPage
// 原则：className / inline style / JSX 结构全部保留 prototype 原样
// 仅做必要的 window.React/ReactDOM 去依赖 + TS 类型 + i18n 简化（STRINGS.zh 硬编码）

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { ClaudeIcon } from '../../components/claude-icon';
import { STRINGS } from '../../data/claude-demo-data';
import { useMembersPageData } from './adapters';

import { ConfirmDialog } from './confirm-dialog';
import { DepartmentEditor, type DeptFormState } from './dept-editor';
import { DepartmentsPane } from './dept-tree';
import { buildDeptLabel, computeDepth } from './helpers';
import { MemberDetail } from './member-detail';
import { MemberEditor } from './member-editor';
import { MoveDialog } from './move-dialog';
import { OffboardDialog } from './offboard-dialog';
import type {
  ConfirmDialogState,
  ContextMenuState,
  Department,
  DepartmentWithCount,
  Member,
  OffboardPayload,
  ToastState,
} from './types';

// ---- Empty state ----
interface EmptyStateProps {
  t: typeof STRINGS.zh;
  onAdd: () => void;
}

function EmptyState({ t, onAdd }: EmptyStateProps) {
  return (
    <div className="empty">
      <div className="empty__icon">
        <ClaudeIcon name="users" size={26} />
      </div>
      <h3>{t.no_results}</h3>
      <p>{t.no_results_hint}</p>
      <button className="btn btn--primary" onClick={onAdd}>
        <ClaudeIcon name="plus" size={13} /> {t.add_member}
      </button>
    </div>
  );
}

export function ClaudeMembersPage() {
  // i18n 简化：固定中文（prototype 本身用 t 变量，此处直接取 STRINGS.zh）
  const lang = 'zh' as const;
  const t = STRINGS.zh;

  // ---- 真实 API 数据（读）----
  const { members: apiMembers, departments: apiDepartments } = useMembersPageData();

  // ---- Local mutable store（在 API 数据基础上支持本地 CRUD 预览）----
  // 注意：CRUD 写操作暂未对接后端（TODO: 接 usePostUser/usePutUserById/useDeleteUserById）
  const [members, setMembers] = useState<Member[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);

  // 用 ref 追踪是否已初始化，避免用户本地编辑被 API 刷新覆盖
  const membersSeeded = useRef(false);
  const deptsSeeded = useRef(false);

  useEffect(() => {
    if (!membersSeeded.current && apiMembers.length > 0) {
      setMembers(apiMembers);
      membersSeeded.current = true;
    }
  }, [apiMembers]);

  useEffect(() => {
    if (!deptsSeeded.current && apiDepartments.length > 0) {
      setDepartments(apiDepartments);
      deptsSeeded.current = true;
    }
  }, [apiDepartments]);

  const [tab, setTab] = useState<'members' | 'depts' | 'left'>('members');
  const [activeDept, setActiveDept] = useState<string>('root');
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [query, setQuery] = useState('');
  const [deptQuery, setDeptQuery] = useState('');
  const [status, setStatus] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'list' | 'card'>('list');
  const [directOnly, setDirectOnly] = useState(false);

  // Dialogs
  const [editor, setEditor] = useState<{ open: boolean; member: Member | null }>({
    open: false,
    member: null,
  });
  const [detail, setDetail] = useState<{ open: boolean; member: Member | null }>({
    open: false,
    member: null,
  });
  const [moveDlg, setMoveDlg] = useState<{ open: boolean; ids: number[] }>({
    open: false,
    ids: [],
  });
  const [offDlg, setOffDlg] = useState<{ open: boolean; ids: number[] }>({
    open: false,
    ids: [],
  });
  const [confirmDlg, setConfirmDlg] = useState<ConfirmDialogState>({ open: false });
  const [deptEditor, setDeptEditor] = useState<{
    open: boolean;
    dept: Department | null;
    parent: Department | null;
  }>({ open: false, dept: null, parent: null });
  const [deptMenu, setDeptMenu] = useState<ContextMenuState | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [rowMenu, setRowMenu] = useState<ContextMenuState | null>(null);

  const showToast = (text: string, tone: ToastState['tone'] = 'brand') => {
    setToast({ text, tone, id: Date.now() });
    setTimeout(() => setToast(null), 2600);
  };

  // Descendants helper
  const descendantIds = (deptId: string): Set<string> => {
    const bag = new Set<string>([deptId]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const d of departments) {
        if (d.parent && bag.has(d.parent) && !bag.has(d.id)) {
          bag.add(d.id);
          grew = true;
        }
      }
    }
    return bag;
  };

  // Filtered dept list (for tree display)
  const filteredDepts = useMemo(() => {
    if (!deptQuery.trim()) return departments;
    const q = deptQuery.toLowerCase();
    return departments.filter((d) => (d.name_zh + d.name_en).toLowerCase().includes(q));
  }, [departments, deptQuery]);

  // Filtered members
  const filtered = useMemo(() => {
    const deptIds = directOnly ? new Set([activeDept]) : descendantIds(activeDept);
    return members.filter((m) => {
      // tab
      if (tab === 'left' && m.status !== 'left') return false;
      if (tab !== 'left' && m.status === 'left') return false;
      // active dept (skip if root)
      if (activeDept !== 'root' && !deptIds.has(m.dept_id)) return false;
      if (status !== 'all' && m.status !== status) return false;
      if (query) {
        const q = query.toLowerCase();
        return (m.name_zh + m.name_en + m.email + (m.phone || '') + (m.employee_no || ''))
          .toLowerCase()
          .includes(q);
      }
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [members, tab, activeDept, status, query, directOnly, departments]);

  // Recompute dept counts from live members
  const deptCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of members) {
      if (m.status === 'left') continue;
      let cur: Department | undefined = departments.find((d) => d.id === m.dept_id);
      while (cur) {
        map.set(cur.id, (map.get(cur.id) || 0) + 1);
        cur = cur.parent ? departments.find((dd) => dd.id === cur!.parent) : undefined;
      }
    }
    return map;
  }, [members, departments]);

  const departmentsWithCount: DepartmentWithCount[] = useMemo(
    () => departments.map((d) => ({ ...d, count: deptCounts.get(d.id) || 0 })),
    [departments, deptCounts],
  );

  // ---- CRUD ----
  const handleSaveMember = (m: Member) => {
    if (editor.member) {
      setMembers((arr) => arr.map((x) => (x.id === m.id ? { ...x, ...m } : x)));
      showToast(t.toast_updated);
      if (detail.open && detail.member?.id === m.id)
        setDetail({ open: true, member: { ...detail.member, ...m } });
    } else {
      const newId = Math.max(0, ...members.map((x) => x.id)) + 1;
      const neo: Member = {
        ...m,
        id: newId,
        join_date: m.join_date || new Date().toISOString().slice(0, 10),
      };
      setMembers((arr) => [neo, ...arr]);
      showToast(t.toast_created);
    }
    setEditor({ open: false, member: null });
  };

  const handleToggleStatus = (m: Member) => {
    const next = m.status === 'disabled' ? 'active' : 'disabled';
    setMembers((arr) => arr.map((x) => (x.id === m.id ? { ...x, status: next } : x)));
    if (detail.open && detail.member?.id === m.id)
      setDetail({ open: true, member: { ...detail.member, status: next } });
    showToast(t.toast_status_changed);
  };

  const handleResendInvite = (_m: Member) => {
    showToast(t.toast_invite_sent);
  };

  const handleOffboardConfirm = ({ reason, effective, note }: OffboardPayload) => {
    const ids = new Set(offDlg.ids);
    setMembers((arr) =>
      arr.map((m) =>
        ids.has(m.id)
          ? { ...m, status: 'left', off_reason: reason, off_date: effective, off_note: note }
          : m,
      ),
    );
    showToast(t.toast_offboarded.replace('{n}', String(ids.size)));
    setOffDlg({ open: false, ids: [] });
    setSelected(new Set());
    if (detail.open && detail.member && ids.has(detail.member.id))
      setDetail({ open: false, member: null });
  };

  const handleMoveConfirm = (targetDeptId: string) => {
    const ids = new Set(moveDlg.ids);
    setMembers((arr) =>
      arr.map((m) =>
        ids.has(m.id)
          ? {
              ...m,
              dept_id: targetDeptId,
              dept_zh: buildDeptLabel(targetDeptId, departments, 'zh'),
              dept_en: buildDeptLabel(targetDeptId, departments, 'en'),
            }
          : m,
      ),
    );
    showToast(t.toast_moved.replace('{n}', String(ids.size)));
    setMoveDlg({ open: false, ids: [] });
    setSelected(new Set());
  };

  const handleSaveDept = (d: DeptFormState) => {
    if (deptEditor.dept) {
      setDepartments((arr) =>
        arr.map((x) =>
          x.id === d.id
            ? {
                ...x,
                name_zh: d.name_zh,
                name_en: d.name_en,
                parent: d.parent,
                leader_id: d.leader_id,
                depth: computeDepth(d.parent, arr),
              }
            : x,
        ),
      );
      showToast(t.toast_updated);
    } else {
      const newId = 'dept-' + Date.now();
      const neo: Department = {
        id: newId,
        name_zh: d.name_zh,
        name_en: d.name_en,
        parent: d.parent,
        leader_id: d.leader_id,
        depth: computeDepth(d.parent, departments),
        count: 0,
      };
      setDepartments((arr) => [...arr, neo]);
      showToast(t.toast_dept_created);
    }
    setDeptEditor({ open: false, dept: null, parent: null });
  };

  const handleDeleteDept = (dept: Department) => {
    const all = descendantIds(dept.id);
    const hasMembers = members.some((m) => all.has(m.dept_id) && m.status !== 'left');
    if (hasMembers) {
      showToast(t.dept_has_members, 'danger');
      return;
    }
    setConfirmDlg({
      open: true,
      title: t.delete_dept_confirm,
      message: t.delete_dept_msg,
      confirmLabel: t.delete,
      confirmTone: 'danger',
      icon: 'lock',
      onConfirm: () => {
        setDepartments((arr) => arr.filter((d) => !all.has(d.id)));
        if (all.has(activeDept)) setActiveDept('root');
        setConfirmDlg({ open: false });
        showToast(t.toast_deleted);
      },
    });
  };

  // ---- UI helpers ----
  const toggle = (id: number) => {
    const s = new Set(selected);
    if (s.has(id)) s.delete(id);
    else s.add(id);
    setSelected(s);
  };
  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map((m) => m.id)));
  };

  const statusBadge = (s: string) => {
    const map: Record<string, { tone: string; label: string }> = {
      active: { tone: 'success', label: t.active },
      pending: { tone: 'warning', label: t.pending },
      disabled: { tone: 'danger', label: t.disabled },
      left: { tone: 'info', label: t.left },
    };
    const it = map[s] || { tone: 'info', label: s };
    return <span className={`badge badge--${it.tone} badge--dot`}>{it.label}</span>;
  };

  // Close dept menu + row menu on outside click
  useEffect(() => {
    if (!deptMenu && !rowMenu) return;
    const close = () => {
      setDeptMenu(null);
      setRowMenu(null);
    };
    const timer = setTimeout(
      () => document.addEventListener('click', close, { once: true }),
      0,
    );
    return () => clearTimeout(timer);
  }, [deptMenu, rowMenu]);

  const activeDeptObj = departmentsWithCount.find((d) => d.id === activeDept);

  return (
    <div className="page page-enter">
      <div className="page__crumbs">
        <span>{t.org_structure}</span>
        <ClaudeIcon name="chevron_right" size={12} />
        <span>{t.members_depts}</span>
      </div>
      <div className="page__header">
        <div>
          <h1 className="page__title">{t.page_members}</h1>
          <p className="page__desc">{t.page_members_desc}</p>
        </div>
        <div className="segmented">
          <button className="segmented__btn segmented__btn--active">
            <ClaudeIcon name="settings" size={12} /> {t.base_mode}
          </button>
          <button className="segmented__btn">
            <ClaudeIcon name="users" size={12} /> {t.hr_mode}
          </button>
        </div>
      </div>

      <div className="tabs">
        {(
          [
            { id: 'members', label: t.members_tab },
            { id: 'depts', label: t.depts_tab },
            { id: 'left', label: t.left_tab },
          ] as const
        ).map((tb) => (
          <button
            key={tb.id}
            className={'tabs__btn' + (tab === tb.id ? ' tabs__btn--active' : '')}
            onClick={() => {
              setTab(tb.id);
              setSelected(new Set());
            }}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {tab === 'depts' ? (
        <DepartmentsPane
          t={t}
          lang={lang}
          departments={departmentsWithCount}
          members={members}
          onNew={(parent) => setDeptEditor({ open: true, dept: null, parent })}
          onEdit={(d) => setDeptEditor({ open: true, dept: d, parent: null })}
          onDelete={handleDeleteDept}
        />
      ) : (
        <div className="members-page__layout">
          {/* Dept tree */}
          <div className="card dept-tree-card">
            <div className="dept-tree-card__head">
              <div className="input-wrap">
                <ClaudeIcon name="search" />
                <input
                  className="input input--with-icon"
                  placeholder={lang === 'zh' ? '搜索部门…' : 'Search department…'}
                  value={deptQuery}
                  onChange={(e) => setDeptQuery(e.target.value)}
                />
              </div>
            </div>
            <div className="tree">
              {filteredDepts.map((d) => {
                const live = departmentsWithCount.find((x) => x.id === d.id) || {
                  ...d,
                  count: 0,
                };
                return (
                  <div
                    key={d.id}
                    className={'tree__item' + (activeDept === d.id ? ' tree__item--active' : '')}
                    onClick={() => setActiveDept(d.id)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setDeptMenu({ id: d.id, x: e.clientX, y: e.clientY });
                    }}
                    style={{ paddingLeft: 10 + d.depth * 16 }}
                  >
                    {d.depth === 0 ? (
                      <div className="tree__mark">{lang === 'zh' ? '昕' : 'A'}</div>
                    ) : (
                      <ClaudeIcon
                        name={d.depth === 1 ? 'building' : 'users'}
                        size={13}
                        style={{ color: 'var(--fg-subtle)' }}
                      />
                    )}
                    <span className="tree__label">
                      {lang === 'zh' ? d.name_zh : d.name_en}
                    </span>
                    <span className="tree__count">{live.count}</span>
                    <button
                      className="btn btn--ghost btn--icon btn--sm tree__more"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeptMenu({ id: d.id, x: e.clientX, y: e.clientY });
                      }}
                    >
                      <ClaudeIcon name="dots" size={12} />
                    </button>
                  </div>
                );
              })}
              <button
                className="tree__new"
                onClick={() =>
                  setDeptEditor({
                    open: true,
                    dept: null,
                    parent: activeDeptObj ?? null,
                  })
                }
              >
                <ClaudeIcon name="plus" size={13} /> {t.new_dept}
              </button>
            </div>
          </div>

          {/* Right content */}
          <div className="card members-main">
            <div className="members-main__head">
              <div style={{ minWidth: 0 }}>
                <div className="members-main__title">
                  {lang === 'zh' ? activeDeptObj?.name_zh : activeDeptObj?.name_en}
                  <span className="members-main__count">
                    {t.total_count} · {filtered.length}
                  </span>
                </div>
              </div>
              <div className="members-main__actions">
                <div className="segmented">
                  <button
                    className={
                      'segmented__btn' + (viewMode === 'list' ? ' segmented__btn--active' : '')
                    }
                    onClick={() => setViewMode('list')}
                  >
                    <ClaudeIcon name="list" size={12} />
                  </button>
                  <button
                    className={
                      'segmented__btn' + (viewMode === 'card' ? ' segmented__btn--active' : '')
                    }
                    onClick={() => setViewMode('card')}
                  >
                    <ClaudeIcon name="grid_view" size={12} />
                  </button>
                </div>
                <select
                  className="select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="all">
                    {t.account_status}:{t.all}
                  </option>
                  <option value="active">{t.active}</option>
                  <option value="pending">{t.pending}</option>
                  <option value="disabled">{t.disabled}</option>
                </select>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={directOnly}
                    onChange={(e) => setDirectOnly(e.target.checked)}
                  />{' '}
                  {t.direct_only}
                </label>
              </div>
            </div>

            <div className="members-main__toolbar">
              <div className="input-wrap" style={{ flex: 1, minWidth: 200, maxWidth: 360 }}>
                <ClaudeIcon name="search" />
                <input
                  className="input input--with-icon"
                  style={{ width: '100%' }}
                  placeholder={t.search_name_email}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              {selected.size > 0 ? (
                <div className="bulk-bar">
                  <span className="bulk-bar__count">
                    {t.bulk_selected.replace('{n}', String(selected.size))}
                  </span>
                  <button
                    className="btn btn--ghost btn--sm"
                    onClick={() => setSelected(new Set())}
                  >
                    {t.clear_selection}
                  </button>
                  <div className="bulk-bar__sep" />
                  <button
                    className="btn btn--secondary btn--sm"
                    onClick={() => setMoveDlg({ open: true, ids: [...selected] })}
                  >
                    <ClaudeIcon name="arrow_right" size={12} /> {t.change_dept}
                  </button>
                  <button
                    className="btn btn--secondary btn--sm"
                    style={{ color: 'var(--danger)' }}
                    onClick={() => setOffDlg({ open: true, ids: [...selected] })}
                  >
                    <ClaudeIcon name="lock" size={12} /> {t.set_leave}
                  </button>
                </div>
              ) : (
                <>
                  <div style={{ flex: 1 }} />
                  <button className="btn btn--secondary">
                    <ClaudeIcon name="upload" size={13} /> {t.batch_import}
                  </button>
                  <button
                    className="btn btn--secondary"
                    onClick={() => setEditor({ open: true, member: null })}
                  >
                    <ClaudeIcon name="user_plus" size={13} /> {t.invite}
                  </button>
                  <button
                    className="btn btn--primary"
                    onClick={() => setEditor({ open: true, member: null })}
                  >
                    <ClaudeIcon name="plus" size={13} /> {t.add_member}
                  </button>
                </>
              )}
            </div>

            {filtered.length === 0 ? (
              <EmptyState t={t} onAdd={() => setEditor({ open: true, member: null })} />
            ) : viewMode === 'list' ? (
              <div style={{ overflow: 'auto' }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th style={{ width: 36 }}>
                        <div
                          className={
                            'checkbox' +
                            (selected.size === filtered.length && filtered.length
                              ? ' checkbox--checked'
                              : '')
                          }
                          onClick={toggleAll}
                        >
                          {selected.size === filtered.length && filtered.length > 0 && (
                            <ClaudeIcon name="check" size={11} />
                          )}
                        </div>
                      </th>
                      <th>{t.name}</th>
                      <th>{t.account_status}</th>
                      <th>{t.phone}</th>
                      <th>{t.dept}</th>
                      <th>{t.last_active}</th>
                      <th style={{ textAlign: 'right' }}>{t.actions}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((m) => (
                      <tr
                        key={m.id}
                        className={selected.has(m.id) ? 'table__row--selected' : ''}
                      >
                        <td>
                          <div
                            className={
                              'checkbox' + (selected.has(m.id) ? ' checkbox--checked' : '')
                            }
                            onClick={() => toggle(m.id)}
                          >
                            {selected.has(m.id) && <ClaudeIcon name="check" size={11} />}
                          </div>
                        </td>
                        <td>
                          <div
                            className="member-cell"
                            onClick={() => setDetail({ open: true, member: m })}
                          >
                            <div className="avatar" style={{ background: m.color }}>
                              {m.initials}
                            </div>
                            <div>
                              <div className="member-cell__name">
                                {lang === 'zh' ? m.name_zh : m.name_en}
                              </div>
                              <div className="member-cell__email">{m.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>{statusBadge(m.status)}</td>
                        <td className="mono muted">{m.phone || '—'}</td>
                        <td className="muted">{lang === 'zh' ? m.dept_zh : m.dept_en}</td>
                        <td className="muted sm">{m.last}</td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <button
                            className="btn btn--ghost btn--sm"
                            style={{ color: 'var(--brand)' }}
                            onClick={() => setDetail({ open: true, member: m })}
                          >
                            {t.details}
                          </button>
                          <button
                            className="btn btn--ghost btn--sm btn--icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              setRowMenu({ id: m.id, x: e.clientX, y: e.clientY });
                            }}
                          >
                            <ClaudeIcon name="dots" size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="grid grid-3" style={{ padding: 20 }}>
                {filtered.map((m) => (
                  <div
                    key={m.id}
                    className="member-card"
                    onClick={() => setDetail({ open: true, member: m })}
                  >
                    <div className="member-card__top">
                      <div className="avatar avatar--lg" style={{ background: m.color }}>
                        {m.initials}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="member-card__name">
                          {lang === 'zh' ? m.name_zh : m.name_en}
                          {statusBadge(m.status)}
                        </div>
                        <div className="member-card__email">{m.email}</div>
                      </div>
                    </div>
                    <div className="member-card__row">
                      <ClaudeIcon name="building" size={12} />{' '}
                      {lang === 'zh' ? m.dept_zh : m.dept_en}
                    </div>
                    <div className="member-card__row mono">
                      <ClaudeIcon name="phone" size={12} /> {m.phone || '—'}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="members-main__footer">
              <span>
                {lang === 'zh' ? `共 ${filtered.length} 条` : `${filtered.length} total`}
              </span>
              <div style={{ display: 'flex', gap: 4 }}>
                <button className="btn btn--ghost btn--icon btn--sm">
                  <ClaudeIcon name="chevron_left" size={14} />
                </button>
                <button className="btn btn--secondary btn--sm">1</button>
                <button className="btn btn--ghost btn--icon btn--sm">
                  <ClaudeIcon name="chevron_right" size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dialogs (portals) */}
      <MemberEditor
        open={editor.open}
        member={editor.member}
        onClose={() => setEditor({ open: false, member: null })}
        onSave={handleSaveMember}
        departments={departmentsWithCount}
        lang={lang}
        t={t}
      />
      <MemberDetail
        open={detail.open}
        member={detail.member}
        onClose={() => setDetail({ open: false, member: null })}
        departments={departmentsWithCount}
        lang={lang}
        t={t}
        onEdit={(m) => {
          setDetail({ open: false, member: null });
          setEditor({ open: true, member: m });
        }}
        onOffboard={(m) => setOffDlg({ open: true, ids: [m.id] })}
        onToggleStatus={handleToggleStatus}
        onResend={handleResendInvite}
      />
      <MoveDialog
        open={moveDlg.open}
        onClose={() => setMoveDlg({ open: false, ids: [] })}
        onConfirm={handleMoveConfirm}
        count={moveDlg.ids.length}
        departments={departmentsWithCount}
        lang={lang}
        t={t}
      />
      <OffboardDialog
        open={offDlg.open}
        onClose={() => setOffDlg({ open: false, ids: [] })}
        onConfirm={handleOffboardConfirm}
        members={members.filter((m) => offDlg.ids.includes(m.id))}
        lang={lang}
        t={t}
      />
      <DepartmentEditor
        open={deptEditor.open}
        dept={deptEditor.dept}
        parent={deptEditor.parent}
        onClose={() => setDeptEditor({ open: false, dept: null, parent: null })}
        onSave={handleSaveDept}
        departments={departmentsWithCount}
        members={members}
        lang={lang}
        t={t}
      />
      <ConfirmDialog
        open={confirmDlg.open}
        title={confirmDlg.title}
        message={confirmDlg.message}
        confirmLabel={confirmDlg.confirmLabel}
        confirmTone={confirmDlg.confirmTone}
        icon={confirmDlg.icon}
        onConfirm={confirmDlg.onConfirm}
        onClose={() => setConfirmDlg({ open: false })}
      />

      {/* Dept context menu (portal) */}
      {deptMenu &&
        createPortal(
          <div
            className="ctxmenu"
            style={{ left: deptMenu.x, top: deptMenu.y }}
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const d = departmentsWithCount.find((x) => x.id === deptMenu.id);
              if (!d) return null;
              return (
                <>
                  <button
                    onClick={() => {
                      setActiveDept(d.id);
                      setDeptMenu(null);
                    }}
                  >
                    <ClaudeIcon name="eye" size={12} />{' '}
                    {lang === 'zh' ? '查看成员' : 'View members'}
                  </button>
                  <button
                    onClick={() => {
                      setDeptEditor({ open: true, dept: null, parent: d });
                      setDeptMenu(null);
                    }}
                  >
                    <ClaudeIcon name="plus" size={12} /> {t.add_sub_dept}
                  </button>
                  <button
                    onClick={() => {
                      setDeptEditor({ open: true, dept: d, parent: null });
                      setDeptMenu(null);
                    }}
                  >
                    <ClaudeIcon name="edit" size={12} /> {t.rename}
                  </button>
                  {d.id !== 'root' && (
                    <button
                      className="ctxmenu__danger"
                      onClick={() => {
                        setDeptMenu(null);
                        handleDeleteDept(d);
                      }}
                    >
                      <ClaudeIcon name="lock" size={12} /> {t.delete}
                    </button>
                  )}
                </>
              );
            })()}
          </div>,
          document.body,
        )}

      {/* Row context menu */}
      {rowMenu &&
        createPortal(
          <div
            className="ctxmenu"
            style={{ left: rowMenu.x - 180, top: rowMenu.y + 8 }}
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const m = members.find((x) => x.id === rowMenu.id);
              if (!m) return null;
              return (
                <>
                  <button
                    onClick={() => {
                      setDetail({ open: true, member: m });
                      setRowMenu(null);
                    }}
                  >
                    <ClaudeIcon name="eye" size={12} /> {t.details}
                  </button>
                  <button
                    onClick={() => {
                      setEditor({ open: true, member: m });
                      setRowMenu(null);
                    }}
                  >
                    <ClaudeIcon name="edit" size={12} /> {t.edit}
                  </button>
                  <button
                    onClick={() => {
                      setMoveDlg({ open: true, ids: [m.id] });
                      setRowMenu(null);
                    }}
                  >
                    <ClaudeIcon name="arrow_right" size={12} /> {t.change_dept}
                  </button>
                  {m.status === 'pending' && (
                    <button
                      onClick={() => {
                        handleResendInvite(m);
                        setRowMenu(null);
                      }}
                    >
                      <ClaudeIcon name="mail" size={12} /> {t.resend_invite}
                    </button>
                  )}
                  {m.status !== 'left' && (
                    <button
                      onClick={() => {
                        handleToggleStatus(m);
                        setRowMenu(null);
                      }}
                    >
                      <ClaudeIcon
                        name={m.status === 'disabled' ? 'check' : 'lock'}
                        size={12}
                      />
                      {m.status === 'disabled' ? t.enable_account : t.disable_account}
                    </button>
                  )}
                  {m.status !== 'left' && (
                    <button
                      className="ctxmenu__danger"
                      onClick={() => {
                        setOffDlg({ open: true, ids: [m.id] });
                        setRowMenu(null);
                      }}
                    >
                      <ClaudeIcon name="user_plus" size={12} /> {t.offboard}
                    </button>
                  )}
                </>
              );
            })()}
          </div>,
          document.body,
        )}

      {/* Toast */}
      {toast &&
        createPortal(
          <div key={toast.id} className={'toast toast--' + toast.tone}>
            <ClaudeIcon name={toast.tone === 'danger' ? 'lock' : 'check'} size={13} />
            {toast.text}
          </div>,
          document.body,
        )}
    </div>
  );
}
