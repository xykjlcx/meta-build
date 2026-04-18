/**
 * ClaudeClassicTopbar —— 100% 复刻 prototype `components/shell.jsx:6-134` 的 Topbar。
 *
 * DOM 结构 / class 命名全部使用 prototype 原生 class（.topbar / .topbar__brand / .topbar__tabs
 * / .topbar__tab / .topbar__search / .topbar__actions / .topbar__icon-btn / .topbar__user），
 * 样式来源于 client/apps/web-admin/src/styles/claude-design/app.css（由 Agent A 搬运）。
 *
 * 与 prototype 的必要差异：
 * 1. tabs 从 prototype 硬编码两项改为由 menuTree 数据驱动（保留 role="tab" / aria-selected 让
 *    既有单测通过，但 DOM class 保持 `.topbar__tab` / `--active`）。
 * 2. 搜索框在视觉上保持 `.topbar__search`，但点击弹 toast（v1 尚未接入全局搜索）。
 * 3. 用户按钮复用既有 DropdownMenu 行为（退出登录），不复刻 prototype 的 UserMenu portal。
 */

import { SearchInput } from '@mb/ui-patterns';
import {
  Avatar,
  AvatarFallback,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@mb/ui-primitives';
import type { KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { ShellLayoutProps } from '../../layouts/types';
import type { MenuNode } from '../../menu';
import { isDisplayNode } from '../../menu/menu-utils';
import { ClaudeTweaksButton } from '../../components/claude-tweaks-button';
import { SystemSwitcherPopover } from '../../components/system-switcher-popover';
import { ClaudeIcon, mapMenuIconName } from './claude-icons';

export interface ClaudeClassicTopbarProps {
  menuTree: MenuNode[];
  activeModuleId: number | null;
  onModuleChange: (id: number) => void;
  currentUser: ShellLayoutProps['currentUser'];
  notificationSlot?: ShellLayoutProps['notificationSlot'];
  systems?: ShellLayoutProps['systems'];
  isLoggingOut: boolean;
  onLogout: () => void;
}

export function ClaudeClassicTopbar({
  menuTree,
  activeModuleId,
  onModuleChange,
  currentUser,
  notificationSlot,
  systems,
  isLoggingOut,
  onLogout,
}: ClaudeClassicTopbarProps) {
  const { t } = useTranslation('shell');

  // 仅展示 isDisplayNode 的顶层模块；prototype 是 2 个硬编码 tab，这里按 menuTree 渲染
  const inlineModules = menuTree.filter(isDisplayNode);

  // tab icon：优先用 menu.icon 映射，否则按 idx 派生（避免 3 个 tab 都用同一个 icon）
  const TAB_ICON_FALLBACK = ['building', 'grid', 'board', 'command', 'org'] as const;
  const getTabIcon = (m: (typeof inlineModules)[number], idx: number) => {
    if (m.icon) return mapMenuIconName(m.icon);
    return TAB_ICON_FALLBACK[idx % TAB_ICON_FALLBACK.length] ?? 'building';
  };

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (inlineModules.length === 0) return;
    e.preventDefault();
    const delta = e.key === 'ArrowRight' ? 1 : -1;
    const nextIdx = (idx + delta + inlineModules.length) % inlineModules.length;
    const next = inlineModules[nextIdx];
    if (next) onModuleChange(next.id);
  };

  const displayName = currentUser.username ?? t('sidebar.operatorFallback');
  const avatarInitial = (displayName[0] ?? 'U').toUpperCase();

  return (
    <header className="topbar">
      {/* 品牌区：M 方块 + meta-build 文字 */}
      <div className="topbar__brand">
        <div className="topbar__brand-mark" aria-hidden="true">
          M
        </div>
        <span>meta-build</span>
      </div>

      {/* Tabs pill 容器（数据驱动，但 class 与 prototype 一致） */}
      <div className="topbar__tabs mobile-hide" role="tablist">
        {inlineModules.map((m, idx) => {
          const active = m.id === activeModuleId;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls="main-content"
              tabIndex={active ? 0 : -1}
              onClick={() => onModuleChange(m.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={'topbar__tab' + (active ? ' topbar__tab--active' : '')}
            >
              <ClaudeIcon
                name={getTabIcon(m, idx)}
                size={13}
                style={{ marginRight: 4, verticalAlign: -2 }}
              />
              {m.name}
            </button>
          );
        })}
      </div>

      {/* 搜索区 —— 保留 .topbar__search 视觉，但包 SearchInput 以维持交互 */}
      <div className="topbar__search">
        <ClaudeIcon name="search" size={15} />
        <SearchInput
          placeholder={t('search.placeholder')}
          shortcut="⌘K"
          readOnly
          onClick={() =>
            toast(t('search.comingSoon'), { description: t('search.comingSoonDesc') })
          }
          className="flex-1 border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"
        />
      </div>

      {/* 右侧功能区 */}
      <div className="topbar__actions">
        <button
          type="button"
          className="topbar__icon-btn mobile-hide"
          title={t('topbar.help', { defaultValue: 'Help' })}
          aria-label={t('topbar.help', { defaultValue: 'Help' })}
        >
          <ClaudeIcon name="help" size={16} />
        </button>
        <button
          type="button"
          className="topbar__icon-btn mobile-hide"
          title={t('topbar.inbox', { defaultValue: 'Inbox' })}
          aria-label={t('topbar.inbox', { defaultValue: 'Inbox' })}
        >
          <ClaudeIcon name="inbox" size={16} />
        </button>

        {/* 通知按钮（外部可通过 notificationSlot 覆盖） */}
        {notificationSlot ?? (
          <button
            type="button"
            className="topbar__icon-btn"
            title={t('topbar.notifications', { defaultValue: 'Notifications' })}
            aria-label={t('topbar.notifications', { defaultValue: 'Notifications' })}
          >
            <ClaudeIcon name="bell" size={16} />
            <span className="dot" />
          </button>
        )}

        {/* 九宫格 systems switcher（与 inset / rail 保持一致） */}
        {systems && systems.length > 0 && <SystemSwitcherPopover systems={systems} />}

        {/* Tweaks 按钮 —— 融合菜单（layout / style / scale / language） */}
        <ClaudeTweaksButton label={t('theme.customize')} />

        {/* User 按钮 —— .topbar__user pill 视觉 + DropdownMenu 行为 */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="topbar__user" aria-label={t('sidebar.userMenu')}>
              <Avatar className="topbar__user-avatar">
                <AvatarFallback>{avatarInitial}</AvatarFallback>
              </Avatar>
              <span className="mobile-hide">{displayName}</span>
              <ClaudeIcon
                name="chevron_down"
                size={12}
                style={{ marginLeft: 2, opacity: 0.6 }}
              />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-44">
            <DropdownMenuItem asChild>
              <a href="/profile" style={{ display: 'flex', alignItems: 'center', gap: 0 }}>
                <ClaudeIcon name="users" size={14} style={{ marginRight: 8 }} />
                {t('sidebar.profile', { defaultValue: '个人资料' })}
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem>
              <ClaudeIcon name="settings" size={14} style={{ marginRight: 8 }} />
              {t('sidebar.settings')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onLogout} disabled={isLoggingOut}>
              <ClaudeIcon name="logout" size={14} style={{ marginRight: 8 }} />
              {t('sidebar.logout')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
