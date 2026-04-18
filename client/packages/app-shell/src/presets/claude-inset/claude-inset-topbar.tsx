/**
 * Claude Inset Topbar — 100% 复刻 prototype `Topbar` (shell.jsx:6-134)
 *
 * 结构（与 prototype 完全一致，使用原生 class）：
 *   <header class="topbar">
 *     <button class="topbar__icon-btn mobile-menu-btn">☰</button>
 *     <div class="topbar__brand"> <mark>A</mark> <span>管理后台</span> </div>
 *     <div class="topbar__tabs mobile-hide">
 *       <button class="topbar__tab topbar__tab--active">...</button>
 *       <button class="topbar__tab">...</button>
 *     </div>
 *     <div class="topbar__search"> <Icon/> <input/> <kbd>⌘K</kbd> </div>
 *     <div class="topbar__actions"> 5 icon-btn + Tweaks popover + user chip </div>
 *   </header>
 *
 * HeaderTab 数据源：meta-build 的 menuTree 顶层模块（DIRECTORY）；原生 `.topbar__tab` 渲染，
 * 不用 Plan A 的 HeaderTabSwitcher（那是 tailwind 风格）。测试需要 role=tab，所以给每个
 * topbar__tab 加 `role="tab"`。
 */

import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ShellLayoutProps } from '../../layouts/types';
import type { MenuNode } from '../../menu';
import { isDisplayNode } from '../../menu/menu-utils';
import { ClaudeTweaksButton } from '../../components/claude-tweaks-button';
import { ClaudeIcon } from './claude-icons';

interface ClaudeInsetTopbarProps {
  menuTree: MenuNode[];
  activeModuleId: number | null;
  onModuleChange: (id: number) => void;
  currentUser: ShellLayoutProps['currentUser'];
  notificationSlot?: ShellLayoutProps['notificationSlot'];
  onToggleMobile?: () => void;
  isLoggingOut: boolean;
  onLogout: () => void;
}

export function ClaudeInsetTopbar({
  menuTree,
  activeModuleId,
  onModuleChange,
  currentUser,
  notificationSlot,
  onToggleMobile,
  isLoggingOut,
  onLogout,
}: ClaudeInsetTopbarProps) {
  const { t } = useTranslation('shell');
  const [search, setSearch] = useState('');

  const modules = menuTree.filter(isDisplayNode);
  const brandLabel = t('mix.title', { defaultValue: 'meta-build' });

  // tab icon：按 menu.icon 映射（常见后端候选集），否则按 idx 派生（避免所有 tab 一样）
  const resolveTabIcon = (icon: string | null, idx: number): string => {
    if (icon) {
      if (icon === 'users') return 'users';
      if (icon === 'bell') return 'bell';
      if (icon === 'link') return 'link';
      if (icon === 'folder') return 'tree';
      if (icon === 'file-text') return 'msg';
      if (icon === 'layout-grid') return 'grid';
      if (icon === 'settings') return 'settings';
    }
    const fallback = ['building', 'grid', 'board', 'command', 'org'];
    return fallback[idx % fallback.length] ?? 'building';
  };

  return (
    <header className="topbar">
      {/* 移动端 menu 按钮 */}
      <button
        type="button"
        className="topbar__icon-btn mobile-menu-btn"
        onClick={onToggleMobile}
        aria-label={t('sidebar.expand', { defaultValue: 'menu' })}
      >
        <ClaudeIcon name="menu" size={18} />
      </button>

      {/* Brand */}
      <div className="topbar__brand">
        <div className="topbar__brand-mark" aria-hidden="true">
          M
        </div>
        <span>{brandLabel}</span>
      </div>

      {/* Header tabs — 顶层模块切换（tablist 语义保留给测试） */}
      <div className="topbar__tabs mobile-hide" role="tablist" aria-label={brandLabel}>
        {modules.map((mod, idx) => {
          const active = mod.id === activeModuleId;
          const tabIcon = resolveTabIcon(mod.icon, idx);
          return (
            <button
              key={mod.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`topbar__tab${active ? ' topbar__tab--active' : ''}`}
              onClick={() => onModuleChange(mod.id)}
            >
              <ClaudeIcon
                name={tabIcon}
                size={13}
                style={{ marginRight: 4, verticalAlign: -2 }}
              />
              {mod.name}
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div className="topbar__search">
        <ClaudeIcon name="search" size={15} />
        <input
          placeholder={t('search.placeholder')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label={t('search.open')}
        />
        <kbd>⌘ K</kbd>
      </div>

      {/* Actions */}
      <div className="topbar__actions">
        <button
          type="button"
          className="topbar__icon-btn mobile-hide"
          title={t('topbar.help')}
          aria-label={t('topbar.help')}
        >
          <ClaudeIcon name="help" size={16} />
        </button>
        <button
          type="button"
          className="topbar__icon-btn mobile-hide"
          title={t('topbar.inbox')}
          aria-label={t('topbar.inbox')}
        >
          <ClaudeIcon name="inbox" size={16} />
        </button>
        {notificationSlot ?? (
          <button
            type="button"
            className="topbar__icon-btn"
            title={t('topbar.notifications')}
            aria-label={t('topbar.notifications')}
          >
            <ClaudeIcon name="bell" size={16} />
            <span className="dot" />
          </button>
        )}
        <button
          type="button"
          className="topbar__icon-btn mobile-hide"
          title={t('system.switcher')}
          aria-label={t('system.switcher')}
        >
          <ClaudeIcon name="grid" size={16} />
        </button>

        {/* Tweaks 按钮 —— 融合菜单（layout / style / scale / language） */}
        <ClaudeTweaksButton label={t('theme.customize')} />

        {/* User chip */}
        <ClaudeInsetUserMenu
          currentUser={currentUser}
          isLoggingOut={isLoggingOut}
          onLogout={onLogout}
        />
      </div>
    </header>
  );
}

// ─── User chip ───────────────────────────────────────────────

interface UserMenuProps {
  currentUser: ShellLayoutProps['currentUser'];
  isLoggingOut: boolean;
  onLogout: () => void;
}

/**
 * 复刻 prototype `topbar__user` + UserMenu popover。
 * meta-build 把 UserMenu 简化成：点击 chip → 显示 logout。后续可扩展更多项。
 */
function ClaudeInsetUserMenu({ currentUser, isLoggingOut, onLogout }: UserMenuProps) {
  const { t } = useTranslation('shell');
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  const displayName = currentUser.username ?? t('sidebar.operatorFallback');
  const initials = displayName.slice(0, 2).toUpperCase();

  return (
    <div style={{ position: 'relative' }}>
      <button
        ref={btnRef}
        type="button"
        className="topbar__user"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('sidebar.userMenu')}
      >
        <span className="topbar__user-avatar">{initials}</span>
        <span className="mobile-hide">{displayName}</span>
        <ClaudeIcon
          name="chevron_down"
          size={12}
          style={{ marginLeft: 2, opacity: 0.6 }}
        />
      </button>
      {open && (
        <div
          role="menu"
          className="popover"
          style={{
            position: 'absolute',
            top: '100%',
            right: 0,
            marginTop: 8,
            minWidth: 160,
            padding: 6,
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
          onMouseLeave={() => setOpen(false)}
        >
          <a
            role="menuitem"
            href="/profile"
            className="sidebar__item"
            onClick={() => setOpen(false)}
            style={{ textDecoration: 'none' }}
          >
            <span className="sidebar__item-label">
              {t('sidebar.profile', { defaultValue: '个人资料' })}
            </span>
          </a>
          <button
            type="button"
            role="menuitem"
            className="sidebar__item"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
            disabled={isLoggingOut}
          >
            <span className="sidebar__item-label">{t('sidebar.logout')}</span>
          </button>
        </div>
      )}
    </div>
  );
}
