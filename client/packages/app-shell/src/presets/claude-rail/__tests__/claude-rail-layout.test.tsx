import '@testing-library/jest-dom/vitest';
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { __testPathname, renderWithShell } from '../../__tests__/test-utils';
import { ClaudeRailLayout } from '../claude-rail-layout';

// mock useAuth，绕过 TanStack Query 依赖
vi.mock('../../../auth', async () => {
  const actual = await vi.importActual<typeof import('../../../auth')>('../../../auth');
  return {
    ...actual,
    useAuth: () => ({
      logout: vi.fn(),
      isLoggingOut: false,
    }),
  };
});

// mock 整个 TanStack Router 模块，避免在测试里搭 Router 实例
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => vi.fn(),
  useRouterState: ({
    select,
  }: {
    select: (state: { location: { pathname: string } }) => unknown;
  }) => select({ location: { pathname: __testPathname.current } }),
  // biome-ignore lint/suspicious/noExplicitAny: mock 组件不需要强类型
  Link: ({ children, to, ...rest }: any) => (
    <a href={typeof to === 'string' ? to : '#'} {...rest}>
      {children}
    </a>
  ),
}));

describe('ClaudeRailLayout', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders prototype native shell: .app.layout--rail + .bg-blobs + .topbar + .sidebar', () => {
    const { container } = renderWithShell('/system/members', ClaudeRailLayout);

    // 根容器使用 prototype 原生 class `.app.layout--rail`
    const appRoot = container.querySelector('.app.layout--rail');
    expect(appRoot).not.toBeNull();

    // bg-blobs 装饰存在（rail 启用背景装饰）
    expect(screen.getByTestId('bg-blobs')).toBeInTheDocument();

    // Topbar 用原生 .topbar class
    expect(container.querySelector('.topbar')).not.toBeNull();

    // HeaderTab 仍然存在（顶层模块切换用 role=tab，prototype .topbar__tab）
    expect(screen.getByRole('tab', { name: /组织管理/ })).toBeInTheDocument();

    // Sidebar 用原生 .sidebar class（窄化由 CSS .layout--rail .sidebar { width: 64px } 完成）
    const aside = screen.getByRole('complementary');
    expect(aside.className).toMatch(/\bsidebar\b/);
  });

  it('sidebar items render icon + label + title tooltip (CSS 隐藏 label 由 .layout--rail 负责)', () => {
    renderWithShell('/system/members', ClaudeRailLayout);

    // Sidebar item 以 Link 形式渲染（rail 模式 CSS 将 .sidebar__item-label 设为 display:none，
    // 但 DOM 文本保留供屏幕阅读器 / 原生 title tooltip 读取）
    const link = screen.getByRole('link', { name: '成员与部门' });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('title', '成员与部门');
    expect(link.className).toMatch(/\bsidebar__item\b/);
  });

  it('active sidebar item carries data-active + aria-current', () => {
    renderWithShell('/system/members', ClaudeRailLayout);

    const activeLink = screen.getByRole('link', { name: '成员与部门' });
    expect(activeLink).toHaveAttribute('data-active', 'true');
    expect(activeLink).toHaveAttribute('aria-current', 'page');
  });
});
