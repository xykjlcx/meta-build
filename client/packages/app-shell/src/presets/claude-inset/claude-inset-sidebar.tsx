/**
 * Claude Inset Sidebar — 100% 复刻 prototype `Sidebar` (shell.jsx:137-198)
 *
 * 结构与 prototype 完全一致：
 *   `<aside class="sidebar">` → 多个 `.sidebar__group` → 可选 `.sidebar__label`
 *   → `.sidebar__item` (active 态加 `sidebar__item--active`，多层下钻加 `sidebar__item--child`)
 *   item 内部 `.sidebar__item-icon` + `.sidebar__item-label`
 *
 * 数据源：prototype 是硬编码 groups。meta-build 用 menuTree 驱动，规则：
 *   - activeSubmenu 的每一个顶层子节点 → 一个 `.sidebar__group`
 *   - 若该顶层子节点有进一步 children，label = 节点名 + 渲染子项；否则 label = null + 直接当作一个 item
 *
 * disabled 项：menuTree 目前没有 disabled 字段，meta-build 仅靠 visible=false 过滤。
 * 保留 prototype 的 opacity+cursor 写法（inline style）给未来扩展。
 */

import { useTranslation } from 'react-i18next';
import type { ShellLayoutProps } from '../../layouts/types';
import type { MenuNode } from '../../menu';
import { getDisplayChildren, isDisplayNode } from '../../menu/menu-utils';
import { ClaudeIcon, type ClaudeIconName } from './claude-icons';

interface ClaudeInsetSidebarProps {
  activeSubmenu: MenuNode[];
  currentPathname: string;
  resolveMenuHref?: ShellLayoutProps['resolveMenuHref'];
  onNavigate: (href: string) => void;
}

/**
 * 把 menuTree 的 MenuNode.icon 字段映射到 prototype 的 ClaudeIconName。
 * 未匹配的 fallback 到 'chart'（prototype Overview 默认）。
 */
function mapMenuIcon(raw: string | null | undefined): ClaudeIconName {
  if (!raw) return 'chart';
  // 常见语义等价：lucide 命名 → prototype 命名
  const aliases: Record<string, ClaudeIconName> = {
    'users-round': 'users',
    user: 'users',
    team: 'users',
    department: 'org',
    role: 'shield',
    menu: 'tree',
    'layout-dashboard': 'chart',
    dashboard: 'chart',
    notification: 'msg',
    bell: 'msg',
    announcement: 'msg',
    enterprise: 'building',
    building: 'building',
    shield: 'shield',
    lock: 'lock',
    cloud: 'cloud',
    wallet: 'wallet',
    mail: 'mail',
    link: 'link',
    video: 'video',
    board: 'board',
    sparkle: 'sparkle',
    'check-double': 'check_double',
    tree: 'tree',
    org: 'org',
    tag: 'tag',
    settings: 'settings',
    chart: 'chart',
    grid: 'grid',
    // 已是 prototype 原名
    users: 'users',
    msg: 'msg',
  };
  return aliases[raw] ?? (isClaudeIconName(raw) ? (raw as ClaudeIconName) : 'chart');
}

const KNOWN_ICONS: ReadonlySet<string> = new Set([
  'search',
  'bell',
  'help',
  'grid',
  'msg',
  'inbox',
  'chart',
  'building',
  'users',
  'shield',
  'org',
  'tag',
  'settings',
  'link',
  'video',
  'board',
  'wallet',
  'mail',
  'sparkle',
  'cloud',
  'lock',
  'check_double',
  'tree',
  'menu',
  'x',
  'palette',
  'layout',
  'rows',
  'command',
  'chevron_down',
  'chevron_right',
]);

function isClaudeIconName(name: string): boolean {
  return KNOWN_ICONS.has(name);
}

/** 判断节点是否是 active（URL 匹配）。 */
function isNodeActive(
  node: MenuNode,
  currentPathname: string,
  resolveMenuHref?: ShellLayoutProps['resolveMenuHref'],
): boolean {
  if (!resolveMenuHref) return false;
  const href = resolveMenuHref(node);
  if (!href) return false;
  return currentPathname === href || currentPathname.startsWith(`${href}/`);
}

interface SidebarItemProps {
  node: MenuNode;
  depth: number;
  currentPathname: string;
  resolveMenuHref?: ShellLayoutProps['resolveMenuHref'];
  onNavigate: (href: string) => void;
}

function SidebarItem({
  node,
  depth,
  currentPathname,
  resolveMenuHref,
  onNavigate,
}: SidebarItemProps) {
  const href = resolveMenuHref?.(node) ?? null;
  const children = getDisplayChildren(node);
  const hasChildren = children.length > 0;
  const active = isNodeActive(node, currentPathname, resolveMenuHref);

  const itemClass =
    `sidebar__item${active ? ' sidebar__item--active' : ''}` +
    (depth > 0 ? ' sidebar__item--child' : '');

  const disabled = !href && !hasChildren;
  const icon = mapMenuIcon(node.icon);

  return (
    <>
      <button
        type="button"
        className={itemClass}
        onClick={() => {
          if (disabled) return;
          if (href) onNavigate(href);
        }}
        style={disabled ? { opacity: 0.55, cursor: 'default' } : undefined}
        title={node.name}
        aria-current={active ? 'page' : undefined}
      >
        <span className="sidebar__item-icon">
          <ClaudeIcon name={icon} size={15} />
        </span>
        <span className="sidebar__item-label">{node.name}</span>
        {node.badge != null && <span className="sidebar__item-badge">{node.badge}</span>}
      </button>
      {hasChildren &&
        children.map((child) => (
          <SidebarItem
            key={child.id}
            node={child}
            depth={depth + 1}
            currentPathname={currentPathname}
            resolveMenuHref={resolveMenuHref}
            onNavigate={onNavigate}
          />
        ))}
    </>
  );
}

export function ClaudeInsetSidebar({
  activeSubmenu,
  currentPathname,
  resolveMenuHref,
  onNavigate,
}: ClaudeInsetSidebarProps) {
  const { t } = useTranslation('shell');

  const groups = activeSubmenu.filter(isDisplayNode);

  return (
    <aside
      className="sidebar"
      aria-label={t('mix.moduleSidebarHint', { defaultValue: '二级导航' })}
    >
      {groups.map((group) => {
        const children = getDisplayChildren(group);
        const hasChildren = children.length > 0;
        // 顶层有 children → 作为 group.label + 渲染子项；
        // 顶层是叶子 → 作为单 item group（label=null）
        return (
          <div className="sidebar__group" key={group.id}>
            {hasChildren && <div className="sidebar__label">{group.name}</div>}
            {hasChildren
              ? children.map((child) => (
                  <SidebarItem
                    key={child.id}
                    node={child}
                    depth={0}
                    currentPathname={currentPathname}
                    resolveMenuHref={resolveMenuHref}
                    onNavigate={onNavigate}
                  />
                ))
              : (
                  <SidebarItem
                    key={group.id}
                    node={group}
                    depth={0}
                    currentPathname={currentPathname}
                    resolveMenuHref={resolveMenuHref}
                    onNavigate={onNavigate}
                  />
                )}
          </div>
        );
      })}
    </aside>
  );
}
