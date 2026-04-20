import {
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  cn,
} from '@mb/ui-primitives';
import {
  BarChart3,
  BookOpen,
  GitBranch,
  LayoutDashboard,
  LayoutGrid,
  MessageSquare,
  MoreHorizontal,
  Package,
  UsersRound,
  Wallet,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import type { SystemItem } from '../layouts/types';

/**
 * 九宫格"系统级切换"Popover（飞书 App Launcher 视觉语言）。
 *
 * - 数据由 L5（web-admin）硬编码注入（Q9：v1 前端静态）
 * - 每个系统渲染为"彩色圆角方块 + 白色 Lucide 图标 + 文字标签"，参考飞书九宫格
 * - 当前系统高亮底色（轻微描边）
 * - 未上线系统整块变灰（不改颜色仅降透明度），Tooltip 显示"敬请期待"
 */
const ICON_MAP: Record<string, ComponentType<{ className?: string }>> = {
  'layout-dashboard': LayoutDashboard,
  wallet: Wallet,
  'users-round': UsersRound,
  package: Package,
  'bar-chart-3': BarChart3,
  'book-open': BookOpen,
  'git-branch': GitBranch,
  'message-square': MessageSquare,
  'more-horizontal': MoreHorizontal,
};

/** 每个系统的主题色（飞书风格，按 key 硬编码） */
const COLOR_MAP: Record<string, string> = {
  admin: 'from-sky-500 to-blue-600',
  finance: 'from-amber-400 to-orange-500',
  crm: 'from-violet-500 to-purple-600',
  logistics: 'from-emerald-400 to-green-600',
  analytics: 'from-cyan-400 to-teal-500',
  knowledge: 'from-indigo-400 to-indigo-600',
  workflow: 'from-rose-400 to-pink-500',
  messaging: 'from-blue-400 to-sky-500',
  more: 'from-slate-400 to-slate-500',
};

export interface SystemSwitcherPopoverProps {
  systems: SystemItem[];
}

export function SystemSwitcherPopover({ systems }: SystemSwitcherPopoverProps) {
  const { t } = useTranslation('shell');
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('system.switcher', { defaultValue: 'Systems' })}
        >
          <LayoutGrid className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-3">
        <div className="grid grid-cols-3 gap-1">
          {systems.map((s) => {
            const Icon = ICON_MAP[s.icon] ?? LayoutGrid;
            const gradient = COLOR_MAP[s.key] ?? 'from-slate-400 to-slate-500';
            const tile = (
              <button
                type="button"
                disabled={s.disabled}
                className={cn(
                  'group relative w-full flex flex-col items-center justify-center gap-2 p-3 rounded-lg text-xs',
                  'transition-all duration-150',
                  !s.disabled && 'hover:bg-accent/50',
                  s.current && 'bg-accent/40',
                  s.disabled && 'cursor-not-allowed',
                )}
              >
                <span
                  className={cn(
                    'flex size-11 items-center justify-center rounded-[12px] shadow-sm',
                    'bg-gradient-to-br text-white',
                    gradient,
                    s.disabled && 'opacity-50 grayscale-[30%]',
                    !s.disabled && 'group-hover:scale-105 transition-transform duration-150',
                  )}
                >
                  <Icon className="size-5" />
                </span>
                {/* labelKey 来自 L5 注入的 SystemItem（string），t() 类型窄化到 shell namespace 字面量，
                    运行时仍按 key 查表，因此用 `as never` 旁路类型检查 */}
                <span
                  className={cn(
                    'text-foreground/80 font-medium leading-tight',
                    s.disabled && 'text-muted-foreground/70',
                  )}
                >
                  {t(s.labelKey as never)}
                </span>
              </button>
            );
            if (s.disabled) {
              // 原生 disabled button 不响应 hover，需用 <span> 包裹以触发 Tooltip
              return (
                <Tooltip key={s.key}>
                  <TooltipTrigger asChild>
                    <span className="block">{tile}</span>
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    {t('system.comingSoon', { defaultValue: '敬请期待' })}
                  </TooltipContent>
                </Tooltip>
              );
            }
            return <div key={s.key}>{tile}</div>;
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
