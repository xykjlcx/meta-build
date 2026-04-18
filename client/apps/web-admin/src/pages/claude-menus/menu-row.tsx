// 1:1 翻译自 prototype menus.jsx 中的 MenuRow
// className / inline style 全部保留 prototype 原样

import { useEffect, useState } from 'react';

import { ClaudeIcon } from '../../components/claude-icon';

import type { FlatMenuRow, MenuNode, MenuStatus, MenuType } from './types';

type Lang = 'zh' | 'en';

interface MenuRowProps {
  row: FlatMenuRow;
  lang: Lang;
  expanded: Set<string>;
  toggle: (id: string) => void;
  onEdit: (node: MenuNode) => void;
  onAddChild: (parent: MenuNode) => void;
  onDelete: (node: MenuNode) => void;
  onToggleStatus: (node: MenuNode) => void;
  onDuplicate: (node: MenuNode) => void;
}

type Tone = 'info' | 'brand' | 'success' | 'danger' | 'warning';

export function MenuRow({
  row,
  lang,
  expanded,
  toggle,
  onEdit,
  onAddChild,
  onDelete,
  onToggleStatus,
  onDuplicate,
}: MenuRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const close = () => setMenuOpen(false);
    const tid = window.setTimeout(() => window.addEventListener('click', close, { once: true }), 0);
    return () => {
      window.clearTimeout(tid);
      window.removeEventListener('click', close);
    };
  }, [menuOpen]);

  const typeBadge = (type: MenuType) => {
    const map: Record<MenuType, { tone: Tone; label: string }> = {
      group: { tone: 'info', label: lang === 'zh' ? '分组' : 'Group' },
      menu: { tone: 'brand', label: lang === 'zh' ? '菜单' : 'Menu' },
      action: { tone: 'success', label: lang === 'zh' ? '按钮' : 'Action' },
    };
    const it = map[type];
    return <span className={`badge badge--${it.tone}`}>{it.label}</span>;
  };

  const statusBadge = (s: MenuStatus) => {
    const map: Record<MenuStatus, { tone: Tone; label: string }> = {
      active: { tone: 'success', label: lang === 'zh' ? '启用' : 'Active' },
      disabled: { tone: 'danger', label: lang === 'zh' ? '停用' : 'Disabled' },
      hidden: { tone: 'warning', label: lang === 'zh' ? '隐藏' : 'Hidden' },
    };
    const it = map[s];
    return <span className={`badge badge--${it.tone} badge--dot`}>{it.label}</span>;
  };

  const dimmed = row.status !== 'active';

  // 从 FlatMenuRow 剥离出 MenuNode，交给回调使用
  const nodeOf = (r: FlatMenuRow): MenuNode => {
    const { depth: _depth, ...rest } = r;
    void _depth;
    return rest;
  };

  return (
    <tr className="menu-row" style={{ opacity: dimmed ? 0.62 : 1 }}>
      <td>
        <div style={{ display: 'flex', alignItems: 'center', paddingLeft: row.depth * 22 }}>
          {row.children ? (
            <button
              type="button"
              onClick={() => toggle(row.id)}
              className="menu-row__chevron"
              style={{ transform: expanded.has(row.id) ? 'rotate(90deg)' : 'rotate(0deg)' }}
              aria-label={expanded.has(row.id) ? 'collapse' : 'expand'}
            >
              <ClaudeIcon name="chevron_right" size={12} />
            </button>
          ) : (
            <span style={{ width: 22, display: 'inline-block' }} />
          )}
          <div className="menu-row__icon" data-type={row.type}>
            <ClaudeIcon name={row.icon} size={14} />
          </div>
          <span style={{ fontWeight: row.type === 'group' ? 600 : 500 }}>
            {lang === 'zh' ? row.name_zh : row.name_en}
          </span>
        </div>
      </td>
      <td>{typeBadge(row.type)}</td>
      <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--fg-muted)' }}>{row.path}</td>
      <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>
        <code style={{ padding: '2px 6px', background: 'var(--bg-sunken)', borderRadius: 4, color: 'var(--fg-muted)' }}>
          {row.perm}
        </code>
      </td>
      <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--fg-muted)' }}>{row.order}</td>
      <td>{statusBadge(row.status)}</td>
      <td style={{ textAlign: 'right', whiteSpace: 'nowrap', position: 'relative' }}>
        {row.type !== 'action' && (
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => onAddChild(nodeOf(row))}
            title={lang === 'zh' ? '新增子项' : 'Add child'}
          >
            <ClaudeIcon name="plus" size={12} /> {lang === 'zh' ? '子项' : 'Child'}
          </button>
        )}
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={() => onEdit(nodeOf(row))}
          title={lang === 'zh' ? '编辑' : 'Edit'}
          style={{ color: 'var(--brand)' }}
        >
          <ClaudeIcon name="edit" size={12} />
        </button>
        <button
          type="button"
          className="btn btn--ghost btn--sm btn--icon"
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen(!menuOpen);
          }}
          title={lang === 'zh' ? '更多' : 'More'}
        >
          <ClaudeIcon name="dots" size={13} />
        </button>
        {menuOpen && (
          <div className="row-menu" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="row-menu__item"
              onClick={() => {
                onToggleStatus(nodeOf(row));
                setMenuOpen(false);
              }}
            >
              <ClaudeIcon name={row.status === 'active' ? 'lock' : 'check'} size={12} />
              {row.status === 'active' ? (lang === 'zh' ? '停用' : 'Disable') : lang === 'zh' ? '启用' : 'Enable'}
            </button>
            <button
              type="button"
              className="row-menu__item"
              onClick={() => {
                onDuplicate(nodeOf(row));
                setMenuOpen(false);
              }}
            >
              <ClaudeIcon name="copy" size={12} /> {lang === 'zh' ? '复制' : 'Duplicate'}
            </button>
            <div className="row-menu__divider" />
            <button
              type="button"
              className="row-menu__item row-menu__item--danger"
              onClick={() => {
                onDelete(nodeOf(row));
                setMenuOpen(false);
              }}
            >
              <ClaudeIcon name="trash" size={12} /> {lang === 'zh' ? '删除' : 'Delete'}
            </button>
          </div>
        )}
      </td>
    </tr>
  );
}
