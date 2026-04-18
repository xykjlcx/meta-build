/**
 * ClaudeTweaksButton — 三个 claude-* preset 共享的调色板融合菜单按钮。
 *
 * 融合了以下五个维度的切换：
 *   1. Style（主题色调，从 styleRegistry 读取）
 *   2. Layout preset（从 layoutRegistry 动态读取所有已注册 preset）
 *   3. ColorMode（light / dark）
 *   4. Scale（compact / default / comfortable）
 *   5. Language（zh-CN / en-US）
 *
 * 触发器视觉：用 `.topbar__icon-btn` + inline palette SVG，与 Claude Design prototype 完全一致。
 * Popover 内容：用 `.popover .popover--tweaks` + `.tweaks__*` CSS class，无 shadcn 污染。
 * 定位方案：React Portal 挂到 document.body，位置跟随 trigger button（同 prototype 算法）。
 *
 * 取代了 ClaudeClassicTweaks（classic preset 私有）和 ClaudeInsetTweaksButton（inset preset 私有）。
 */

import { type StyleId, styleRegistry } from '@mb/ui-tokens';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../i18n/use-language';
import { layoutRegistry } from '../layouts/registry-core';
import { useLayoutPreset } from '../layouts/use-layout-preset';
import { type ColorMode, type ThemeScale, useStyle } from '../theme';

// ─── Inline SVG：palette 图标（与 prototype icons.jsx 一致，stroke-width 1.75）───────────

function PaletteIcon({ size = 16 }: { size?: number }) {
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
    >
      <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
      <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
      <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
      <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
      <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
    </svg>
  );
}

function XIcon({ size = 13 }: { size?: number }) {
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
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

// ─── Layout icon 映射（与 prototype 一致：classic=layout / inset=rows / rail=command）────

function LayoutIcon({ presetId, size = 12 }: { presetId: string; size?: number }) {
  if (presetId.includes('rail')) {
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
      >
        <path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3" />
      </svg>
    );
  }
  if (presetId.includes('inset')) {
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
      >
        <line x1="3" y1="9" x2="21" y2="9" />
        <line x1="3" y1="15" x2="21" y2="15" />
        <line x1="3" y1="3" x2="21" y2="3" />
        <line x1="3" y1="21" x2="21" y2="21" />
      </svg>
    );
  }
  // default: layout icon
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
    >
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18" />
      <path d="M9 21V9" />
    </svg>
  );
}

// ─── Swatch 背景色（与 claude-classic-tweaks.tsx 保持一致）────────────────────────────────

function swatchBg(id: StyleId | string): string {
  switch (id) {
    case 'claude-warm':
      return 'linear-gradient(135deg,#fbf4ec,#d97757)';
    case 'classic':
      return 'linear-gradient(135deg,#f5f5f5,#0f172a)';
    case 'lark-console':
      return 'linear-gradient(135deg,#eef3ff,#3370ff)';
    default:
      return 'linear-gradient(135deg,#f3f4f6,#9ca3af)';
  }
}

// ─── TweaksContent：融合菜单（4 行：主题 / 布局 / 密度 / 语言）──────────────────────────

function TweaksContent({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation('shell');
  const { styleId, setStyle, scale, setScale, colorMode, setColorMode } = useStyle();
  const { presetId, setPreset } = useLayoutPreset();
  const { language, setLanguage } = useLanguage();

  const allStyleIds = styleRegistry.getAllIds();
  const availablePresets = layoutRegistry.list();

  const scales: Array<{ id: ThemeScale; name: string }> = [
    { id: 'compact', name: t('theme.scale.compact') },
    { id: 'default', name: t('theme.scale.default') },
    { id: 'comfortable', name: t('theme.scale.comfortable') },
  ];

  const layoutOptions = availablePresets.map((p) => ({
    id: p.id,
    name: p.name.startsWith('layout.') ? t(p.name as never) : p.name,
  }));

  const languages: Array<{ id: 'zh-CN' | 'en-US'; name: string }> = [
    { id: 'zh-CN', name: '中文' },
    { id: 'en-US', name: 'English' },
  ];

  const colorModes: Array<{ id: ColorMode; name: string }> = [
    { id: 'light', name: t('theme.colorMode.light', { defaultValue: 'Light' }) },
    { id: 'dark', name: t('theme.colorMode.dark', { defaultValue: 'Dark' }) },
  ];

  return (
    <>
      {/* Header */}
      <div className="tweaks__header">
        <div className="tweaks__title">
          <PaletteIcon size={14} />
          <span style={{ marginLeft: 6 }}>{t('theme.customize')}</span>
        </div>
        <button
          type="button"
          className="topbar__icon-btn"
          style={{ width: 24, height: 24 }}
          onClick={onClose}
          aria-label={t('sidebar.close', { defaultValue: 'Close' })}
        >
          <XIcon size={13} />
        </button>
      </div>

      {/* Row 1: Theme swatches */}
      <div className="tweaks__row">
        <span className="tweaks__row-label">{t('theme.styleLabel')}</span>
        <div className="tweaks__swatches">
          {allStyleIds.map((id) => (
            <button
              key={id}
              type="button"
              className={`tweaks__swatch${styleId === id ? ' tweaks__swatch--active' : ''}`}
              style={{ background: swatchBg(id) }}
              onClick={() => setStyle(id)}
              title={t(`theme.styles.${id}` as never, { defaultValue: id })}
              aria-label={t(`theme.styles.${id}` as never, { defaultValue: id })}
              aria-pressed={styleId === id}
            />
          ))}
        </div>
      </div>

      {/* Row 2: Layout — 用 select 承载（preset 数量可扩展，segmented 会溢出） */}
      <div className="tweaks__row">
        <span className="tweaks__row-label">{t('theme.layoutLabel')}</span>
        <div className="tweaks__select-wrap">
          <LayoutIcon presetId={presetId} size={14} />
          <select
            className="tweaks__select"
            value={presetId}
            onChange={(e) => setPreset(e.target.value)}
            aria-label={t('theme.layoutLabel')}
          >
            {layoutOptions.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Row 3: ColorMode segmented */}
      <div className="tweaks__row">
        <span className="tweaks__row-label">
          {t('theme.colorModeLabel', { defaultValue: 'Mode' })}
        </span>
        <div className="segmented">
          {colorModes.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`segmented__btn${colorMode === m.id ? ' segmented__btn--active' : ''}`}
              onClick={() => setColorMode(m.id)}
              aria-pressed={colorMode === m.id}
            >
              {m.name}
            </button>
          ))}
        </div>
      </div>

      {/* Row 4: Density segmented */}
      <div className="tweaks__row">
        <span className="tweaks__row-label">{t('theme.scaleLabel')}</span>
        <div className="segmented">
          {scales.map((d) => (
            <button
              key={d.id}
              type="button"
              className={`segmented__btn${scale === d.id ? ' segmented__btn--active' : ''}`}
              onClick={() => setScale(d.id)}
              aria-pressed={scale === d.id}
            >
              {d.name}
            </button>
          ))}
        </div>
      </div>

      {/* Row 4: Language segmented */}
      <div className="tweaks__row">
        <span className="tweaks__row-label">{t('language.switch')}</span>
        <div className="segmented">
          {languages.map((l) => (
            <button
              key={l.id}
              type="button"
              className={`segmented__btn${language === l.id ? ' segmented__btn--active' : ''}`}
              onClick={() => setLanguage(l.id)}
              aria-pressed={language === l.id}
            >
              {l.name}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

// ─── ClaudeTweaksButton：触发器 + Portal popover ─────────────────────────────────────────

export interface ClaudeTweaksButtonProps {
  /** 无障碍标签（i18n 翻译后传入） */
  label: string;
}

/**
 * 共享调色板按钮组件。三个 claude-* preset 的 topbar 直接 import 并替换原来的私有实现。
 *
 * 用法：
 * ```tsx
 * import { ClaudeTweaksButton } from '../../components/claude-tweaks-button';
 * // 在 topbar actions 区域：
 * <ClaudeTweaksButton label={t('theme.customize')} />
 * ```
 */
export function ClaudeTweaksButton({ label }: ClaudeTweaksButtonProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; right: number }>({ top: 0, right: 0 });
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);

  // 定位 popover：button 底部 + 8px，右对齐
  useLayoutEffect(() => {
    if (!open || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    setPos({ top: rect.bottom + 8, right: window.innerWidth - rect.right });
  }, [open]);

  // 外点击 / Esc / scroll / resize 关闭
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (popRef.current?.contains(target)) return;
      if (btnRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const reposition = () => {
      if (!btnRef.current) return;
      const rect = btnRef.current.getBoundingClientRect();
      setPos({ top: rect.bottom + 8, right: window.innerWidth - rect.right });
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
  }, [open]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className="topbar__icon-btn"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        style={open ? { background: 'var(--bg-sunken)', color: 'var(--fg)' } : undefined}
      >
        <PaletteIcon size={16} />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popRef}
            className="popover popover--tweaks"
            style={{ top: pos.top, right: pos.right }}
            role="dialog"
            aria-label={label}
          >
            <TweaksContent onClose={() => setOpen(false)} />
          </div>,
          document.body,
        )}
    </>
  );
}
