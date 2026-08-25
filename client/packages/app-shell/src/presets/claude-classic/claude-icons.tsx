/**
 * claude-classic 专用精简 icon 组件。
 *
 * 直接从 Claude Design prototype `components/icons.jsx` 抠出需要的几条 path，
 * 保持 stroke/strokeWidth/viewBox 与 prototype 完全一致（lucide-style, 24×24, stroke-width 1.75）。
 *
 * 为什么不复用 lucide-react：
 * 1. prototype 的 class 选择器（`.sidebar__item-icon` / `.topbar__icon-btn`）假设了 SVG 的
 *    `stroke="currentColor"` + `fill="none"`，与 lucide 默认一致但 sizing 不同（lucide 默认 24，
 *    prototype 这里显式 size prop 决定 width/height）。
 * 2. 精简集（约 20 个 icon），避免 lucide tree-shake 不干净。
 * 3. Agent 并行期间不碰全局 icons —— Agent A 搬 CSS / B 写 inset / D 写 rail。先各自 inline。
 */

import type { CSSProperties, ReactElement } from 'react';

type IconName =
  | 'menu'
  | 'building'
  | 'grid'
  | 'search'
  | 'help'
  | 'inbox'
  | 'bell'
  | 'palette'
  | 'chevron_down'
  | 'x'
  | 'layout'
  | 'rows'
  | 'command'
  | 'chart'
  | 'users'
  | 'shield'
  | 'org'
  | 'tree'
  | 'tag'
  | 'settings'
  | 'msg'
  | 'link'
  | 'video'
  | 'board'
  | 'wallet'
  | 'mail'
  | 'sparkle'
  | 'cloud'
  | 'lock'
  | 'check_double'
  | 'logout'
  | 'user';

const ICON_PATHS: Record<IconName, ReactElement> = {
  menu: (
    <>
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </>
  ),
  building: (
    <>
      <rect x="4" y="2" width="16" height="20" rx="2" />
      <path d="M9 22v-4h6v4" />
      <path d="M8 6h.01" />
      <path d="M16 6h.01" />
      <path d="M12 6h.01" />
      <path d="M12 10h.01" />
      <path d="M12 14h.01" />
      <path d="M16 10h.01" />
      <path d="M16 14h.01" />
      <path d="M8 10h.01" />
      <path d="M8 14h.01" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
    </>
  ),
  inbox: (
    <>
      <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
      <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
    </>
  ),
  bell: (
    <>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </>
  ),
  palette: (
    <>
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="3" />
      <path d="M15.5 4.5 13 7" />
      <path d="M19.5 8.5 17 11" />
      <path d="M19.5 15.5 17 13" />
      <path d="M15.5 19.5 13 17" />
      <path d="M8.5 19.5 11 17" />
      <path d="M4.5 15.5 7 13" />
      <path d="M4.5 8.5 7 11" />
      <path d="M8.5 4.5 11 7" />
    </>
  ),
  chevron_down: (
    <>
      <polyline points="6 9 12 15 18 9" />
    </>
  ),
  x: (
    <>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </>
  ),
  layout: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="3" y1="9" x2="21" y2="9" />
      <line x1="9" y1="21" x2="9" y2="9" />
    </>
  ),
  rows: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="3" y1="12" x2="21" y2="12" />
    </>
  ),
  command: (
    <>
      <path d="M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3z" />
    </>
  ),
  chart: (
    <>
      <line x1="12" y1="20" x2="12" y2="10" />
      <line x1="18" y1="20" x2="18" y2="4" />
      <line x1="6" y1="20" x2="6" y2="16" />
    </>
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  shield: (
    <>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
    </>
  ),
  org: (
    <>
      <rect x="3" y="3" width="6" height="6" rx="1" />
      <rect x="15" y="3" width="6" height="6" rx="1" />
      <rect x="9" y="15" width="6" height="6" rx="1" />
      <path d="M6 9v3a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V9" />
      <path d="M12 14v1" />
    </>
  ),
  tree: (
    <>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </>
  ),
  tag: (
    <>
      <path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <circle cx="7" cy="7" r="1.5" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.38.17.87.5 1 1h.09A2 2 0 1 1 21 13h-.09c-.7 0-1.31.41-1.51 1z" />
    </>
  ),
  msg: (
    <>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </>
  ),
  link: (
    <>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </>
  ),
  video: (
    <>
      <polygon points="23 7 16 12 23 17 23 7" />
      <rect x="1" y="5" width="15" height="14" rx="2" />
    </>
  ),
  board: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="9" y1="3" x2="9" y2="21" />
      <line x1="15" y1="3" x2="15" y2="21" />
    </>
  ),
  wallet: (
    <>
      <path d="M19 7h2a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a1 1 0 0 1 1 1v3z" />
      <circle cx="17" cy="13" r="1" />
    </>
  ),
  mail: (
    <>
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </>
  ),
  sparkle: (
    <>
      <path d="M12 3v4" />
      <path d="M12 17v4" />
      <path d="m5 12-2 0" />
      <path d="m21 12-2 0" />
      <path d="M12 7l2 3 3 2-3 2-2 3-2-3-3-2 3-2z" />
    </>
  ),
  cloud: (
    <>
      <path d="M17.5 19a4.5 4.5 0 1 0-1.42-8.77A6.5 6.5 0 0 0 4 12.5 5 5 0 0 0 6.5 22H17a3 3 0 0 0 .5-3" />
    </>
  ),
  lock: (
    <>
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </>
  ),
  check_double: (
    <>
      <path d="m2 12 5 5 10-10" />
      <path d="m10 17 10-10" />
    </>
  ),
  logout: (
    <>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </>
  ),
  user: (
    <>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </>
  ),
};

export interface ClaudeIconProps {
  name: IconName;
  size?: number;
  style?: CSSProperties;
  className?: string;
}

export function ClaudeIcon({ name, size = 16, style, className }: ClaudeIconProps) {
  const paths = ICON_PATHS[name];
  if (!paths) return null;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={style}
      className={className}
    >
      {paths}
    </svg>
  );
}

/**
 * 根据后端 MenuVo.icon 字符串映射到 claude-* 风格的 ClaudeIcon name。
 * 未匹配时回退到 `settings` 作为"通用模块"语义。
 *
 * 后端候选集（见 menu/icon-resolver.ts）：settings / users / bell / link / folder / file-text / layout-grid / warehouse
 */
export function mapMenuIconName(iconName: string | null | undefined): IconName {
  switch (iconName) {
    case 'users':
      return 'users';
    case 'bell':
      return 'bell';
    case 'link':
      return 'link';
    case 'folder':
      return 'tree';
    case 'file-text':
      return 'msg';
    case 'layout-grid':
      return 'grid';
    case 'warehouse':
      return 'tree';
    case 'settings':
    default:
      return 'settings';
  }
}
