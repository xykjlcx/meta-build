/**
 * ClaudeClassicLayout —— 100% 复刻 Claude Design prototype `components/shell.jsx` 的
 * Topbar + Sidebar + main 三段结构。
 *
 * 外层 DOM：
 * ```
 * <div class="app layout--classic">
 *   <Topbar />
 *   <div class="layout">
 *     <Sidebar />
 *     <main class="layout__main" id="main-content">{children}</main>
 *   </div>
 * </div>
 * ```
 *
 * `.app` + `.topbar` + `.sidebar` + `.layout__main` 全部来自 prototype `styles/app.css`
 * （已被 Agent A 搬到 `client/apps/web-admin/src/styles/claude-design/app.css`）。
 *
 * classic 与 inset 的关键差异（见 app.css:219-250）：
 * - classic 走 base style：sidebar `border-right: 1px solid var(--border)` + 背景 `var(--bg)`
 * - classic **不**渲染 `<BgBlobs />`（app.css:651 `opacity: 0`）
 * - 主内容直接 `flex: 1 min-width: 0 overflow-y: auto`，没有 inset 的圆角白卡片
 *
 * 子组件全部在本 preset 目录下维护，禁止复用 shadcn Button/Sidebar 包装——这是本次重写的核心诉求。
 */

import { TooltipProvider } from '@mb/ui-primitives';
import { useNavigate, useRouterState } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../auth';
import type { ShellLayoutProps } from '../../layouts/types';
import { useActiveModule } from '../../menu/use-active-module';
import { ClaudeClassicSidebar } from './claude-classic-sidebar';
import { ClaudeClassicTopbar } from './claude-classic-topbar';

export function ClaudeClassicLayout({
  children,
  menuTree,
  currentUser,
  notificationSlot,
  resolveMenuHref,
  systems,
}: ShellLayoutProps) {
  const { t } = useTranslation('shell');
  const { logout, isLoggingOut } = useAuth();
  const navigate = useNavigate();
  const currentPathname = useRouterState({ select: (state) => state.location.pathname });

  const { activeModuleId, setActiveModule, activeSubmenu } = useActiveModule({
    menuTree,
    currentPathname,
    resolveMenuHref,
  });

  const handleNavigate = (href: string) => {
    void navigate({ to: href as never });
  };

  return (
    <TooltipProvider>
      <div className="app layout--classic">
        <ClaudeClassicTopbar
          menuTree={menuTree}
          activeModuleId={activeModuleId}
          onModuleChange={setActiveModule}
          currentUser={currentUser}
          notificationSlot={notificationSlot}
          systems={systems}
          isLoggingOut={isLoggingOut}
          onLogout={() => logout()}
        />

        <div className="layout">
          <ClaudeClassicSidebar
            activeSubmenu={activeSubmenu}
            currentPathname={currentPathname}
            resolveMenuHref={resolveMenuHref}
            onNavigate={handleNavigate}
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
    </TooltipProvider>
  );
}
