/**
 * ClaudeRailLayout — Plan A "claude-rail" preset（100% 复刻 Claude Design prototype）。
 *
 * 对齐参考：
 * - `components/shell.jsx`（Topbar + Sidebar 结构）
 * - `styles/app.css:234-249`（`.layout--rail` 特殊样式：sidebar 窄 64px / 隐藏 label / icon-only）
 * - `styles/app.css` `.bg-blobs`（背景装饰，rail 启用）
 * - `Admin Scaffold.html:97-113`（外层根结构 `.app.layout--{layout}` + `.bg-blobs` + Topbar + `.layout` + Sidebar + main）
 *
 * 关键决策：
 * - 使用 prototype 原生 CSS class（`.app` / `.topbar` / `.sidebar` 等），不使用 shadcn 包装
 * - Sidebar 窄轨道由 CSS（`.layout--rail .sidebar { width: 64px }`）自动实现，JSX 不判断 layout
 * - `.sidebar__label` / `.sidebar__item-label` 由 CSS `display: none` 自动隐藏
 * - hover tooltip 用原生 `title` 属性（prototype shell.jsx:188 的方案），不引入 Radix Tooltip
 * - Topbar 的 JSX 与 claude-classic / claude-inset 一致（prototype 只有一份 Topbar）
 *
 * 为什么保留 useAuth / useNavigate / useRouterState / useActiveModule：
 * 这些是功能基础设施（路由跳转 / 登出 / URL ↔ 菜单推导），非视觉包装，保留不与"复刻原生 DOM"冲突。
 */

import { Link, useNavigate, useRouterState } from '@tanstack/react-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../auth';
import { ClaudeTweaksButton } from '../../components/claude-tweaks-button';
import type { ShellLayoutProps } from '../../layouts/types';
import { type MenuNode, resolveMenuIcon } from '../../menu';
import { isDisplayNode } from '../../menu/menu-utils';
import { useActiveModule } from '../../menu/use-active-module';
import {
  IconBell,
  IconBuilding,
  IconChevronDown,
  IconGrid,
  IconHelp,
  IconInbox,
  IconMenu,
  IconSearch,
} from './claude-icons';

export function ClaudeRailLayout({
  children,
  menuTree,
  currentUser,
  notificationSlot,
  resolveMenuHref,
}: ShellLayoutProps) {
  const { t } = useTranslation('shell');
  const navigate = useNavigate();
  const currentPathname = useRouterState({ select: (state) => state.location.pathname });

  const { activeModuleId, setActiveModule, activeSubmenu } = useActiveModule({
    menuTree,
    currentPathname,
    resolveMenuHref,
  });

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const handleNavigate = (href: string) => {
    setMobileSidebarOpen(false);
    void navigate({ to: href as never });
  };

  return (
    <div className="app layout--rail">
      {/* 背景装饰（prototype `<div className="bg-blobs" />`，rail 启用） */}
      <div className="bg-blobs" data-testid="bg-blobs" aria-hidden="true" />

      <RailTopbar
        menuTree={menuTree}
        activeModuleId={activeModuleId}
        onModuleChange={setActiveModule}
        currentUser={currentUser}
        notificationSlot={notificationSlot}
        onToggleMobileSidebar={() => setMobileSidebarOpen((v) => !v)}
      />

      <div className="layout">
        <RailSidebar
          activeSubmenu={activeSubmenu}
          currentPathname={currentPathname}
          resolveMenuHref={resolveMenuHref}
          onNavigate={handleNavigate}
          open={mobileSidebarOpen}
          moduleLabel={
            menuTree.find((n) => n.id === activeModuleId)?.name ??
            t('mix.moduleSidebarHint', { defaultValue: '二级导航' })
          }
        />

        <main
          id="main-content"
          className="layout__main"
          aria-label={t('layout.mainContent', { defaultValue: 'Main content' })}
        >
          {children}
        </main>
      </div>
    </div>
  );
}

// ─── RailTopbar ─────────────────────────────────────────────
//
// 100% 复刻 prototype shell.jsx:6-134 的 Topbar。
// 使用原生 class：.topbar / .topbar__brand / .topbar__tabs / .topbar__search /
// .topbar__icon-btn / .topbar__user。
// 仅把 prototype 的 theme/layout/density/lang Tweaks popover 暂按下不表（Plan A 已有
// ThemeCustomizer 作为独立路径，rail 下不再嵌入 prototype 的 TweaksContent）。

function RailTopbar({
  menuTree,
  activeModuleId,
  onModuleChange,
  currentUser,
  notificationSlot,
  onToggleMobileSidebar,
}: {
  menuTree: MenuNode[];
  activeModuleId: number | null;
  onModuleChange: (id: number) => void;
  currentUser: ShellLayoutProps['currentUser'];
  notificationSlot?: ShellLayoutProps['notificationSlot'];
  onToggleMobileSidebar: () => void;
}) {
  const { t } = useTranslation('shell');
  const [search, setSearch] = useState('');

  const visibleModules = menuTree.filter(isDisplayNode);
  const displayName = currentUser.username ?? t('sidebar.operatorFallback');
  const brandInitial = (displayName[0] ?? 'M').toUpperCase();

  return (
    <header className="topbar">
      {/* 移动端菜单按钮（prototype mobile-menu-btn） */}
      <button
        type="button"
        className="topbar__icon-btn mobile-menu-btn"
        onClick={onToggleMobileSidebar}
        aria-label={t('topbar.help', { defaultValue: 'menu' })}
      >
        <IconMenu size={18} />
      </button>

      {/* 品牌区：M 方块 + meta-build 文字（prototype topbar__brand-mark + span） */}
      <div className="topbar__brand">
        <div className="topbar__brand-mark">M</div>
        <span>meta-build</span>
      </div>

      {/* 顶层模块 Tabs（prototype topbar__tabs，role=tablist 供辅助技术） */}
      <div className="topbar__tabs mobile-hide" role="tablist">
        {visibleModules.map((mod, idx) => {
          const active = mod.id === activeModuleId;
          // rail 的图标库较小，用 idx 交替 building/grid
          const IconTab = idx % 2 === 0 ? IconBuilding : IconGrid;
          return (
            <button
              key={mod.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`topbar__tab${active ? ' topbar__tab--active' : ''}`}
              onClick={() => onModuleChange(mod.id)}
            >
              <IconTab
                size={13}
                style={{ marginRight: 4, verticalAlign: -2 }}
                aria-hidden="true"
              />
              {mod.name}
            </button>
          );
        })}
      </div>

      {/* 搜索（prototype topbar__search，含 kbd 快捷键） */}
      <div className="topbar__search">
        <IconSearch size={15} aria-hidden="true" />
        <input
          type="text"
          placeholder={t('search.placeholder', { defaultValue: '搜索...' })}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label={t('topbar.searchPlaceholder', { defaultValue: '搜索' })}
        />
        <kbd>⌘ K</kbd>
      </div>

      {/* 右侧功能区（prototype topbar__actions） */}
      <div className="topbar__actions">
        <button
          type="button"
          className="topbar__icon-btn mobile-hide"
          title={t('topbar.help', { defaultValue: 'help' })}
          aria-label={t('topbar.help', { defaultValue: 'help' })}
        >
          <IconHelp size={16} />
        </button>
        <button
          type="button"
          className="topbar__icon-btn mobile-hide"
          title={t('topbar.inbox', { defaultValue: 'inbox' })}
          aria-label={t('topbar.inbox', { defaultValue: 'inbox' })}
        >
          <IconInbox size={16} />
        </button>

        {notificationSlot ?? (
          <button
            type="button"
            className="topbar__icon-btn"
            title={t('topbar.notifications', { defaultValue: 'notifications' })}
            aria-label={t('topbar.notifications', { defaultValue: 'notifications' })}
          >
            <IconBell size={16} />
            <span className="dot" aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          className="topbar__icon-btn mobile-hide"
          title="apps"
          aria-label="apps"
        >
          <IconGrid size={16} />
        </button>

        {/* Tweaks 按钮 —— 融合菜单（layout / style / scale / language） */}
        <ClaudeTweaksButton label={t('theme.customize')} />

        <RailUserBadge displayName={displayName} brandInitial={brandInitial} />
      </div>
    </header>
  );
}

function RailUserBadge({
  displayName,
  brandInitial,
}: {
  displayName: string;
  brandInitial: string;
}) {
  const { t } = useTranslation('shell');
  const { logout, isLoggingOut } = useAuth();
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className="topbar__user"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('sidebar.userMenu', { defaultValue: 'User menu' })}
      >
        <span className="topbar__user-avatar">{brandInitial}</span>
        <span className="mobile-hide">{displayName}</span>
        <IconChevronDown size={12} style={{ marginLeft: 2, opacity: 0.6 }} aria-hidden="true" />
      </button>
      {open && (
        // 极简 dropdown，不引入 Radix；点击外部关闭由 document listener 处理（这里保留最简）
        <div
          role="menu"
          style={{
            position: 'absolute',
            top: 56,
            right: 16,
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            boxShadow: 'var(--shadow-sm)',
            padding: 4,
            zIndex: 600,
          }}
          onMouseLeave={() => setOpen(false)}
        >
          <a
            role="menuitem"
            href="/profile"
            onClick={() => setOpen(false)}
            style={{
              display: 'block',
              padding: '6px 12px',
              fontSize: 13,
              color: 'var(--fg)',
              textDecoration: 'none',
            }}
          >
            {t('sidebar.profile', { defaultValue: '个人资料' })}
          </a>
          <button
            type="button"
            role="menuitem"
            disabled={isLoggingOut}
            onClick={() => {
              setOpen(false);
              logout();
            }}
            style={{
              padding: '6px 12px',
              fontSize: 13,
              color: 'var(--fg)',
              background: 'transparent',
              border: 'none',
              width: '100%',
              textAlign: 'left',
              cursor: 'pointer',
            }}
          >
            {t('sidebar.logout', { defaultValue: 'Logout' })}
          </button>
        </div>
      )}
    </>
  );
}

// ─── RailSidebar ────────────────────────────────────────────
//
// 100% 复刻 prototype shell.jsx:137-198 的 Sidebar 结构。
// 使用原生 class：.sidebar / .sidebar__group / .sidebar__label / .sidebar__item /
// .sidebar__item-icon / .sidebar__item-label。
// 窄化 + label 隐藏由 `.layout--rail .sidebar { width: 64px }` +
// `.layout--rail .sidebar__label, .layout--rail .sidebar__item-label { display: none }` 自动完成。
// hover tooltip 用原生 title 属性（prototype shell.jsx:188 的方案）。

function RailSidebar({
  activeSubmenu,
  currentPathname,
  resolveMenuHref,
  onNavigate,
  open,
  moduleLabel,
}: {
  activeSubmenu: MenuNode[];
  currentPathname: string;
  resolveMenuHref?: ShellLayoutProps['resolveMenuHref'];
  onNavigate: (href: string) => void;
  open: boolean;
  moduleLabel: string;
}) {
  const { t } = useTranslation('shell');

  const visibleNodes = activeSubmenu.filter(isDisplayNode);

  return (
    <aside
      className={`sidebar${open ? ' sidebar--open' : ''}`}
      aria-label={t('mix.moduleSidebarHint', { defaultValue: '二级导航' })}
    >
      <div className="sidebar__group">
        <div className="sidebar__label">{moduleLabel}</div>
        {visibleNodes.map((node) => (
          <RailMenuItem
            key={node.id}
            node={node}
            currentPathname={currentPathname}
            resolveMenuHref={resolveMenuHref}
            onNavigate={onNavigate}
          />
        ))}
      </div>
    </aside>
  );
}

function RailMenuItem({
  node,
  currentPathname,
  resolveMenuHref,
  onNavigate,
}: {
  node: MenuNode;
  currentPathname: string;
  resolveMenuHref?: ShellLayoutProps['resolveMenuHref'];
  onNavigate: (href: string) => void;
}) {
  const Icon = resolveMenuIcon(node.icon);
  const href = resolveMenuHref?.(node) ?? null;
  const isActive =
    href != null && (currentPathname === href || currentPathname.startsWith(`${href}/`));

  const itemClassName = `sidebar__item${isActive ? ' sidebar__item--active' : ''}`;

  // rail 模式下 CSS 自动隐藏 .sidebar__item-label，但保留 DOM 文本以供：
  //   - 屏幕阅读器识别可见/可聚焦元素的可访问名
  //   - 切换到 classic/inset 时复用同一份组件
  // hover 时浏览器按 title 属性渲染原生 tooltip，展示完整 label。
  const content = (
    <>
      <span className="sidebar__item-icon">
        <Icon width={15} height={15} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <span className="sidebar__item-label">{node.name}</span>
    </>
  );

  if (href) {
    return (
      <Link
        to={href as never}
        onClick={(e) => {
          e.preventDefault();
          onNavigate(href);
        }}
        className={itemClassName}
        title={node.name}
        aria-label={node.name}
        aria-current={isActive ? 'page' : undefined}
        data-active={isActive ? 'true' : 'false'}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={itemClassName}
      title={node.name}
      aria-label={node.name}
      data-active={isActive ? 'true' : 'false'}
      disabled
    >
      {content}
    </button>
  );
}
