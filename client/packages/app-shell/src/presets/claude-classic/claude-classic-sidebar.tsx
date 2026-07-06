/**
 * ClaudeClassicSidebar —— 100% 复刻 prototype `components/shell.jsx:137-198` 的 Sidebar。
 *
 * DOM 结构 / class 命名：
 * - 外层 `<aside class="sidebar">`，打开移动端时加 `sidebar--open`
 * - 每组 `<div class="sidebar__group">` + 可选 `<div class="sidebar__label">`
 * - 菜单项 `<button class="sidebar__item">` + 激活态 `sidebar__item--active` + 子项 `sidebar__item--child`
 * - 图标包在 `<span class="sidebar__item-icon">`
 *
 * 数据驱动差异：
 * - prototype 的分组标题（"组织架构" / "内容" 等）硬编码在 JSX 里；这里改为按 activeSubmenu
 *   的一级子节点（menuType === 'DIRECTORY' 且含 children）聚合。
 * - 一级子节点若无 children，则直接归入"无标题"匿名分组（prototype 结构一致）。
 *
 * 不渲染 badge（prototype 预留位 `.sidebar__item-badge`，v1 暂无数据）。
 */

import type { MenuNode } from '../../menu';
import { getDisplayChildren, isDisplayNode, matchesMenuHref } from '../../menu/menu-utils';
import type { ShellLayoutProps } from '../../layouts/types';
import { ClaudeIcon, mapMenuIconName } from './claude-icons';

export interface ClaudeClassicSidebarProps {
  activeSubmenu: MenuNode[];
  currentPathname: string;
  resolveMenuHref?: ShellLayoutProps['resolveMenuHref'];
  onNavigate: (href: string) => void;
  /** 移动端打开 sidebar 的标志位（prototype `.sidebar--open`） */
  mobileOpen?: boolean;
}

interface SidebarGroup {
  id: string;
  /** 分组标题；为 null 时不渲染 `.sidebar__label` */
  label: string | null;
  items: MenuNode[];
}

/**
 * 将当前模块下的子菜单拆分成"有分组标题的目录" + "无标题的叶子" 两类。
 *
 * - 第一层是 DIRECTORY 且含可显示子节点 → 其 name 作为 label，children 作为 items
 * - 第一层是 MENU（叶子节点） → 汇总到末尾一个 label=null 的匿名分组
 */
function buildGroups(submenu: MenuNode[]): SidebarGroup[] {
  const groups: SidebarGroup[] = [];
  const looseItems: MenuNode[] = [];

  for (const node of submenu) {
    if (!isDisplayNode(node)) continue;
    const children = getDisplayChildren(node);
    if (node.menuType === 'DIRECTORY' && children.length > 0) {
      groups.push({
        id: `group-${node.id}`,
        label: node.name,
        items: children,
      });
    } else {
      looseItems.push(node);
    }
  }

  if (looseItems.length > 0) {
    groups.push({ id: 'group-loose', label: null, items: looseItems });
  }

  return groups;
}

export function ClaudeClassicSidebar({
  activeSubmenu,
  currentPathname,
  resolveMenuHref,
  onNavigate,
  mobileOpen = false,
}: ClaudeClassicSidebarProps) {
  const groups = buildGroups(activeSubmenu);
  const className = 'sidebar' + (mobileOpen ? ' sidebar--open' : '');

  return (
    <aside className={className}>
      {groups.map((g) => (
        <div className="sidebar__group" key={g.id}>
          {g.label && <div className="sidebar__label">{g.label}</div>}
          {g.items.map((item) => (
            <ClaudeClassicSidebarItem
              key={item.id}
              node={item}
              currentPathname={currentPathname}
              resolveMenuHref={resolveMenuHref}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      ))}
    </aside>
  );
}

interface SidebarItemProps {
  node: MenuNode;
  currentPathname: string;
  resolveMenuHref?: ShellLayoutProps['resolveMenuHref'];
  onNavigate: (href: string) => void;
  isChild?: boolean;
}

function ClaudeClassicSidebarItem({
  node,
  currentPathname,
  resolveMenuHref,
  onNavigate,
  isChild = false,
}: SidebarItemProps) {
  const href = resolveMenuHref?.(node) ?? null;
  const children = getDisplayChildren(node);
  const active = matchesMenuHref(currentPathname, href);

  const className = [
    'sidebar__item',
    isChild ? 'sidebar__item--child' : '',
    active ? 'sidebar__item--active' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const handleClick = () => {
    if (href) onNavigate(href);
  };

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={handleClick}
        title={node.name}
        aria-current={active ? 'page' : undefined}
        disabled={!href && children.length === 0}
      >
        {!isChild && (
          <span className="sidebar__item-icon">
            <ClaudeIcon name={mapMenuIconName(node.icon)} size={15} />
          </span>
        )}
        <span className="sidebar__item-label">{node.name}</span>
      </button>
      {children.map((child) => (
        <ClaudeClassicSidebarItem
          key={child.id}
          node={child}
          currentPathname={currentPathname}
          resolveMenuHref={resolveMenuHref}
          onNavigate={onNavigate}
          isChild
        />
      ))}
    </>
  );
}
