/**
 * Tweaks popover 内容组件 —— 100% 复刻 Claude Design prototype
 * `components/shell.jsx:201-280` 的 TweaksContent。
 *
 * 4 行设置：主题（swatches）/ 布局（segmented）/ 密度（segmented）/ 语言（segmented）
 *
 * 数据绑定：
 * - 主题 → `useStyle().styleId` / setStyle
 * - 布局 → `useLayoutPreset().presetId` / setPreset（过滤 claude-* 三个 preset）
 * - 密度 → `useStyle().scale`（'compact' | 'default' | 'comfortable'）
 * - 语言 → `i18n.changeLanguage('zh-CN' | 'en-US')`
 *
 * 与 prototype 的差异说明：
 * - prototype 的 3 个 theme id（claude / slate / midnight）映射到我们 styleRegistry 里已有的
 *   3 个 style id（claude-warm / lark-console / classic）—— 保证 ColorMode swatch 数量一致。
 * - swatches 只展示，ColorMode（light/dark）通过已有 DarkModeToggle 在 topbar 上切，
 *   popover 里不再重复放一排。
 */

import { styleRegistry } from '@mb/ui-tokens';
import { useTranslation } from 'react-i18next';
import { useLayoutPreset } from '../../layouts/use-layout-preset';
import { layoutRegistry } from '../../layouts/registry-core';
import { type ThemeScale, useStyle } from '../../theme';
import { ClaudeIcon } from './claude-icons';

/**
 * Theme swatch 视觉配色 —— 与 prototype 的 3 个 swatch 对应。
 * prototype 用 linear-gradient 表达暖色 / 冷色 / 暗色，我们沿用。
 * id 指向 meta-build styleRegistry 中已存在的 StyleId，切换时会读 token。
 */
const THEME_SWATCHES: Array<{
  id: string;
  name: string;
  color: string;
}> = [
  { id: 'claude-warm', name: 'Claude Warm', color: 'linear-gradient(135deg, #fbf4ec, #d97757)' },
  { id: 'lark-console', name: 'Lark Cool', color: 'linear-gradient(135deg, #f2f5fa, #4b63e0)' },
  { id: 'classic', name: 'Classic', color: 'linear-gradient(135deg, #f5f5f5, #0f172a)' },
];

const LAYOUT_OPTIONS: Array<{
  id: string;
  labelKey: string;
  fallback: string;
  icon: 'layout' | 'rows' | 'command';
}> = [
  { id: 'claude-classic', labelKey: 'tweaks.layout.classic', fallback: 'Classic', icon: 'layout' },
  { id: 'claude-inset', labelKey: 'tweaks.layout.inset', fallback: 'Inset', icon: 'rows' },
  { id: 'claude-rail', labelKey: 'tweaks.layout.rail', fallback: 'Rail', icon: 'command' },
];

const DENSITY_OPTIONS: Array<{
  id: ThemeScale;
  labelKey: string;
  fallback: string;
}> = [
  { id: 'compact', labelKey: 'tweaks.density.compact', fallback: 'Compact' },
  { id: 'default', labelKey: 'tweaks.density.default', fallback: 'Default' },
  { id: 'comfortable', labelKey: 'tweaks.density.comfortable', fallback: 'Comfortable' },
];

const LANG_OPTIONS: Array<{ id: 'zh-CN' | 'en-US'; label: string }> = [
  { id: 'zh-CN', label: '中文' },
  { id: 'en-US', label: 'English' },
];

export interface ClaudeClassicTweaksProps {
  onClose: () => void;
}

export function ClaudeClassicTweaks({ onClose }: ClaudeClassicTweaksProps) {
  const { t, i18n } = useTranslation('shell');
  const { styleId, setStyle, scale, setScale } = useStyle();
  const { presetId, setPreset } = useLayoutPreset();

  // 当前语言做前缀匹配（i18n.language 可能是 'zh' / 'zh-CN' 等）
  const currentLang: 'zh-CN' | 'en-US' = i18n.language?.startsWith('zh') ? 'zh-CN' : 'en-US';

  // 根据已注册的 preset id 过滤 —— 避免用户看到一个没被注册的选项
  const availableLayouts = LAYOUT_OPTIONS.filter((l) => layoutRegistry.has(l.id));

  // 根据已注册的 style 过滤（ui-tokens 里可能只注册了部分 id）
  const availableThemes = THEME_SWATCHES.filter((th) => styleRegistry.has(th.id));

  return (
    <>
      <div className="tweaks__header">
        <div className="tweaks__title">
          <ClaudeIcon name="palette" size={14} />
          {t('tweaks.title', { defaultValue: 'Tweaks' })}
        </div>
        <button
          type="button"
          className="topbar__icon-btn"
          style={{ width: 24, height: 24 }}
          onClick={onClose}
          aria-label={t('tweaks.close', { defaultValue: 'Close tweaks' })}
        >
          <ClaudeIcon name="x" size={13} />
        </button>
      </div>

      {/* 主题 */}
      <div className="tweaks__row">
        <span className="tweaks__row-label">{t('tweaks.theme', { defaultValue: 'Theme' })}</span>
        <div className="tweaks__swatches">
          {availableThemes.map((th) => (
            <button
              key={th.id}
              type="button"
              className={
                'tweaks__swatch' + (styleId === th.id ? ' tweaks__swatch--active' : '')
              }
              style={{ background: th.color }}
              onClick={() => setStyle(th.id)}
              title={th.name}
              aria-label={th.name}
              aria-pressed={styleId === th.id}
            />
          ))}
        </div>
      </div>

      {/* 布局 */}
      <div className="tweaks__row">
        <span className="tweaks__row-label">{t('tweaks.layout.label', { defaultValue: 'Layout' })}</span>
        <div className="segmented">
          {availableLayouts.map((l) => {
            const active = presetId === l.id;
            return (
              <button
                key={l.id}
                type="button"
                className={'segmented__btn' + (active ? ' segmented__btn--active' : '')}
                onClick={() => setPreset(l.id)}
                aria-pressed={active}
              >
                <ClaudeIcon name={l.icon} size={12} />
                {t(l.labelKey, { defaultValue: l.fallback })}
              </button>
            );
          })}
        </div>
      </div>

      {/* 密度 */}
      <div className="tweaks__row">
        <span className="tweaks__row-label">{t('tweaks.density.label', { defaultValue: 'Density' })}</span>
        <div className="segmented">
          {DENSITY_OPTIONS.map((d) => {
            const active = scale === d.id;
            return (
              <button
                key={d.id}
                type="button"
                className={'segmented__btn' + (active ? ' segmented__btn--active' : '')}
                onClick={() => setScale(d.id)}
                aria-pressed={active}
              >
                {t(d.labelKey, { defaultValue: d.fallback })}
              </button>
            );
          })}
        </div>
      </div>

      {/* 语言 */}
      <div className="tweaks__row">
        <span className="tweaks__row-label">{t('tweaks.language', { defaultValue: 'Language' })}</span>
        <div className="segmented">
          {LANG_OPTIONS.map((l) => {
            const active = currentLang === l.id;
            return (
              <button
                key={l.id}
                type="button"
                className={'segmented__btn' + (active ? ' segmented__btn--active' : '')}
                onClick={() => {
                  void i18n.changeLanguage(l.id);
                }}
                aria-pressed={active}
              >
                {l.label}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
