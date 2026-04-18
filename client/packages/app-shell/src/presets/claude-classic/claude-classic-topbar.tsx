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
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { ShellLayoutProps } from '../../layouts/types';
import type { MenuNode } from '../../menu';
import { isDisplayNode } from '../../menu/menu-utils';
import { SystemSwitcherPopover } from '../../components/system-switcher-popover';
import { ClaudeClassicTweaks } from './claude-classic-tweaks';
import { ClaudeIcon } from './claude-icons';

interface PopoverPos {
  top: number;
  right: number;
}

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

  const [tweaksOpen, setTweaksOpen] = useState(false);
  const [pos, setPos] = useState<PopoverPos>({ top: 0, right: 0 });
  const tweaksBtnRef = useRef<HTMLButtonElement | null>(null);
  const tweaksPopRef = useRef<HTMLDivElement | null>(null);

  // 定位 popover：按钮底部 + 8px，右对齐（沿用 prototype 算法）
  useLayoutEffect(() => {
    if (!tweaksOpen || !tweaksBtnRef.current) return;
    const r = tweaksBtnRef.current.getBoundingClientRect();
    setPos({ top: r.bottom + 8, right: window.innerWidth - r.right });
  }, [tweaksOpen]);

  // 外点击 / Escape / resize / scroll 关闭（复刻 prototype 的 4 监听器）
  useEffect(() => {
    if (!tweaksOpen) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (
        tweaksPopRef.current &&
        target &&
        !tweaksPopRef.current.contains(target) &&
        tweaksBtnRef.current &&
        !tweaksBtnRef.current.contains(target)
      ) {
        setTweaksOpen(false);
      }
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setTweaksOpen(false);
    };
    const reposition = () => {
      if (!tweaksBtnRef.current) return;
      const r = tweaksBtnRef.current.getBoundingClientRect();
      setPos({ top: r.bottom + 8, right: window.innerWidth - r.right });
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
    };
  }, [tweaksOpen]);

  const popover =
    tweaksOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={tweaksPopRef}
            className="popover popover--tweaks"
            style={{ top: pos.top, right: pos.right }}
            role="dialog"
            aria-label={t('tweaks.title', { defaultValue: 'Tweaks' })}
          >
            <ClaudeClassicTweaks onClose={() => setTweaksOpen(false)} />
          </div>,
          document.body,
        )
      : null;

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
                name="building"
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

        {/* Tweaks 按钮 —— 点击打开 portal popover */}
        <button
          ref={tweaksBtnRef}
          type="button"
          className="topbar__icon-btn"
          title={t('tweaks.title', { defaultValue: 'Tweaks' })}
          aria-label={t('tweaks.title', { defaultValue: 'Tweaks' })}
          aria-expanded={tweaksOpen}
          onClick={() => setTweaksOpen((v) => !v)}
          style={
            tweaksOpen
              ? { background: 'var(--bg-sunken)', color: 'var(--fg)' }
              : undefined
          }
        >
          <ClaudeIcon name="palette" size={16} />
        </button>
        {popover}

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
