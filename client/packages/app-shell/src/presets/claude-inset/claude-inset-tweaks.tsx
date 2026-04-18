/**
 * Claude Inset Tweaks popover — 100% 复刻 prototype `TweaksContent` (shell.jsx:201-280)
 *
 * 4 行配置：
 *   1. 主题色板（swatches）—— 映射到 StyleContext.styleId（claude-warm / classic / lark-console / ...）
 *   2. 布局切换（segmented）—— 切 LayoutPreset（claude-classic / claude-inset / claude-rail）
 *   3. 密度切换（segmented）—— compact / default / comfortable
 *   4. 语言切换（segmented）—— zh-CN / en-US
 *
 * 用 React Portal 挂到 document.body，位置跟随 trigger button，点击外部/Esc/scroll/resize
 * 都关闭。保持 prototype 的毛玻璃白卡效果（靠 .popover / .popover--tweaks / .tweaks__* 类）。
 */

import { type StyleId, styleRegistry } from '@mb/ui-tokens';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../i18n/use-language';
import { layoutRegistry } from '../../layouts/registry-core';
import { useLayoutPreset } from '../../layouts/use-layout-preset';
import { type ThemeScale, useStyle } from '../../theme';
import { ClaudeIcon } from './claude-icons';

interface TweaksButtonProps {
  /** 按钮聚焦用的可访问 label（i18n） */
  label: string;
}

/**
 * 调色板按钮 + 悬浮 Tweaks popover。
 * 按钮用 prototype 的 `.topbar__icon-btn` class，触发后展开一个 320px 宽的毛玻璃白卡。
 */
export function ClaudeInsetTweaksButton({ label }: TweaksButtonProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; right: number }>({ top: 0, right: 0 });
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);

  // 定位 popover 在 button 正下方 8px
  useLayoutEffect(() => {
    if (!open || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    setPos({ top: rect.bottom + 8, right: window.innerWidth - rect.right });
  }, [open]);

  // Outside click / Esc / scroll / resize 关闭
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
        <ClaudeIcon name="palette" size={16} />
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

// ─── Tweaks 4 行配置（主题 / 布局 / 密度 / 语言）──────────────────

function TweaksContent({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation('shell');
  const { styleId, setStyle, scale, setScale } = useStyle();
  const { presetId, setPreset } = useLayoutPreset();
  const { language, setLanguage } = useLanguage();
  const availablePresets = layoutRegistry.list();

  const allStyleIds = styleRegistry.getAllIds();

  // swatch 背景（预置几个），未预置的 styleId 用默认灰
  const swatchBg = (id: StyleId): string => {
    switch (id) {
      case 'claude-warm':
        return 'linear-gradient(135deg,#fbf4ec,#d97757)';
      case 'classic':
        return 'linear-gradient(135deg,#f2f5fa,#4b63e0)';
      case 'lark-console':
        return 'linear-gradient(135deg,#eef3ff,#3370ff)';
      default:
        return 'linear-gradient(135deg,#f3f4f6,#9ca3af)';
    }
  };

  const scales: Array<{ id: ThemeScale; name: string }> = [
    { id: 'compact', name: t('theme.scale.compact') },
    { id: 'default', name: t('theme.scale.default') },
    { id: 'comfortable', name: t('theme.scale.comfortable') },
  ];

  const layoutOptions = availablePresets.map((p) => ({
    id: p.id,
    name: p.name.startsWith('layout.') ? t(p.name as never) : p.name,
    icon: pickLayoutIcon(p.id),
  }));

  const languages: Array<{ id: 'zh-CN' | 'en-US'; name: string }> = [
    { id: 'zh-CN', name: '中文' },
    { id: 'en-US', name: 'English' },
  ];

  return (
    <>
      <div className="tweaks__header">
        <div className="tweaks__title">
          <ClaudeIcon name="palette" size={14} />
          <span style={{ marginLeft: 6 }}>{t('theme.customize')}</span>
        </div>
        <button
          type="button"
          className="topbar__icon-btn"
          style={{ width: 24, height: 24 }}
          onClick={onClose}
          aria-label={t('sidebar.close', { defaultValue: 'close' })}
        >
          <ClaudeIcon name="x" size={13} />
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

      {/* Row 2: Layout segmented */}
      <div className="tweaks__row">
        <span className="tweaks__row-label">{t('theme.layoutLabel')}</span>
        <div className="segmented">
          {layoutOptions.map((l) => (
            <button
              key={l.id}
              type="button"
              className={`segmented__btn${presetId === l.id ? ' segmented__btn--active' : ''}`}
              onClick={() => setPreset(l.id)}
              aria-pressed={presetId === l.id}
            >
              <ClaudeIcon name={l.icon} size={12} />
              <span style={{ marginLeft: 4 }}>{l.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Row 3: Density segmented */}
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

/** Layout preset id → 图标映射（跟 prototype 顺序一致：classic=layout / inset=rows / rail=command） */
function pickLayoutIcon(presetId: string): string {
  if (presetId.includes('rail')) return 'command';
  if (presetId.includes('inset')) return 'rows';
  return 'layout';
}
