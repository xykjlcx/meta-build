/**
 * Claude Rail 局部 icon 集 — 100% 复刻 Claude Design prototype `components/icons.jsx`
 *
 * - app-shell（L4）不能 import web-admin（L5），所以暂时放在 preset 内部
 * - 后期 agent 汇合后会统一抽取到 app-shell 共享位置或使用 lucide-react（prototype 也是 lucide 风格）
 * - stroke/stroke-width 对齐 prototype（`strokeWidth="1.75"` / `strokeLinecap="round"`）
 */
import type { ReactNode, SVGProps } from 'react';

interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

function SvgBase({ size = 16, children, ...rest }: IconProps & { children: ReactNode }) {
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
      {...rest}
    >
      {children}
    </svg>
  );
}

// ─── Topbar icons ───────────────────────────────────────────

export function IconSearch(props: IconProps) {
  return (
    <SvgBase {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </SvgBase>
  );
}

export function IconBell(props: IconProps) {
  return (
    <SvgBase {...props}>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </SvgBase>
  );
}

export function IconHelp(props: IconProps) {
  return (
    <SvgBase {...props}>
      <circle cx="12" cy="12" r="10" />
      <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
    </SvgBase>
  );
}

export function IconInbox(props: IconProps) {
  return (
    <SvgBase {...props}>
      <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
      <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
    </SvgBase>
  );
}

export function IconGrid(props: IconProps) {
  return (
    <SvgBase {...props}>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </SvgBase>
  );
}

export function IconPalette(props: IconProps) {
  return (
    <SvgBase {...props}>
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
    </SvgBase>
  );
}

export function IconChevronDown(props: IconProps) {
  return (
    <SvgBase {...props}>
      <polyline points="6 9 12 15 18 9" />
    </SvgBase>
  );
}

export function IconMenu(props: IconProps) {
  return (
    <SvgBase {...props}>
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </SvgBase>
  );
}

export function IconBuilding(props: IconProps) {
  return (
    <SvgBase {...props}>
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
    </SvgBase>
  );
}
