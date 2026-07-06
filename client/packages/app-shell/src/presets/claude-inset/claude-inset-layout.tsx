/**
 * ClaudeInsetLayout — 100% 复刻 Claude Design prototype `layout--inset`
 *
 * Prototype 入口结构（/components/shell.jsx + Admin Scaffold.html）：
 *   <div class="app layout--inset" data-theme="claude" data-density="default">
 *     <div class="bg-blobs" />
 *     <Topbar />
 *     <div class="layout">
 *       <Sidebar />
 *       <main class="layout__main">{页面内容}</main>
 *     </div>
 *   </div>
 *
 * 关键原则：
 *   1. 外层 class 必须是 `app layout--inset`——触发 app.css 里的 `.layout--inset .xxx` 级联
 *      选择器（边距、卡片化、毛玻璃）。
 *   2. `data-theme` / `data-density` 由 `StyleProvider` 写到 `document.documentElement` +
 *      `document.body`，这里不要重复设置。prototype 在 scaffold 里硬编码是因为没有 provider。
 *   3. Topbar / Sidebar 全部用 prototype 原生 class，舍弃 shadcn Button / Link / ThemeCustomizer
 *      包装——这是此次返工的核心诉求。
 *   4. 不再用 BgBlobs 组件（它走 tailwind class）；改为复用 prototype `.bg-blobs` 类，
 *      测试依然通过 `getByTestId('bg-blobs')`，所以给根节点加 `data-testid`。
 */

import { useNavigate, useRouterState } from '@tanstack/react-router';
import { useAuth } from '../../auth';
import type { ShellLayoutProps } from '../../layouts/types';
import { useActiveModule } from '../../menu/use-active-module';
import { ClaudeInsetSidebar } from './claude-inset-sidebar';
import { ClaudeInsetTopbar } from './claude-inset-topbar';

export function ClaudeInsetLayout({
  children,
  menuTree,
  currentUser,
  notificationSlot,
  resolveMenuHref,
}: ShellLayoutProps) {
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
    <div className="app layout--inset">
      {/* Prototype 的 .bg-blobs 纯 CSS ::before/::after 两个 blob——不需要 JSX 孩子 */}
      <div className="bg-blobs" data-testid="bg-blobs" aria-hidden="true" />

      <ClaudeInsetTopbar
        menuTree={menuTree}
        activeModuleId={activeModuleId}
        onModuleChange={setActiveModule}
        currentUser={currentUser}
        notificationSlot={notificationSlot}
        isLoggingOut={isLoggingOut}
        onLogout={() => logout()}
      />

      <div className="layout">
        <ClaudeInsetSidebar
          activeSubmenu={activeSubmenu}
          currentPathname={currentPathname}
          resolveMenuHref={resolveMenuHref}
          onNavigate={handleNavigate}
        />
        <main id="main-content" className="layout__main">
          {children}
        </main>
      </div>
    </div>
  );
}
