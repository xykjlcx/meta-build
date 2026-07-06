// 1:1 翻译自 prototype menus.jsx 中的 MenuEditor
// className / inline style 全部保留 prototype 原样

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import { ClaudeIcon, type ClaudeIconName } from '../../components/claude-icon';
import { DATA } from '../../data/claude-demo-data';

import { MENU_ICON_PALETTE } from './menu-icons-list';
import type { EditorMode, MenuFormValue, MenuStatus, MenuType } from './types';

type Lang = 'zh' | 'en';
type Tone = 'info' | 'brand' | 'success' | 'danger' | 'warning';
type TabId = 'basic' | 'icon' | 'advanced';

interface MenuEditorProps {
  editor: EditorMode;
  lang: Lang;
  onSave: (data: MenuFormValue) => void;
  onClose: () => void;
}

export function MenuEditor({ editor, lang, onSave, onClose }: MenuEditorProps) {
  const isEdit = editor.mode === 'edit';
  const isChild = editor.mode === 'child';
  const parent = editor.mode === 'child' ? editor.parent : null;
  const node = editor.mode === 'edit' ? editor.node : null;

  // Derive defaults
  const parentPath = parent ? (parent.path || '/') : '/';
  const defaultPathPrefix = parentPath.endsWith('/') ? parentPath : parentPath + '/';
  const defaultPerm = parent ? parent.perm.replace(/\*$/, '') + 'new:*' : 'module:*';

  const [form, setForm] = useState<MenuFormValue>(() => {
    if (isEdit && node) {
      return {
        name_zh: node.name_zh,
        name_en: node.name_en,
        type: node.type,
        icon: node.icon,
        path: node.path,
        perm: node.perm,
        status: node.status,
        order: node.order,
      };
    }
    return {
      name_zh: '',
      name_en: '',
      type: isChild && parent ? (parent.type === 'group' ? 'menu' : 'action') : 'menu',
      icon: 'board' as ClaudeIconName,
      path: isChild ? defaultPathPrefix : '/',
      perm: isChild ? defaultPerm : 'module:*',
      status: 'active',
      order: 1,
    };
  });

  const update = <K extends keyof MenuFormValue>(k: K, v: MenuFormValue[K]) => setForm({ ...form, [k]: v });

  // Auto-sync path from en-name for create modes
  useEffect(() => {
    if (isEdit) return;
    if (!form.name_en) return;
    const slug = form.name_en
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');
    const newPath = isChild ? defaultPathPrefix + slug : '/' + slug;
    // only sync if user hasn't edited path away from the base
    if (form.path === (isChild ? defaultPathPrefix : '/') || form.path === newPath.slice(0, -1)) {
      setForm((f) => ({ ...f, path: newPath }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.name_en]);

  const [activeTab, setActiveTab] = useState<TabId>('basic');
  const valid = form.name_zh && form.name_en && form.path && form.perm;

  const title = isEdit
    ? lang === 'zh'
      ? '编辑菜单'
      : 'Edit menu'
    : isChild && parent
      ? lang === 'zh'
        ? `新增子项 · ${parent.name_zh}`
        : `Add child · ${parent.name_en}`
      : lang === 'zh'
        ? '新建菜单'
        : 'New menu';

  const tabs: Array<{ id: TabId; zh: string; en: string; icon: ClaudeIconName }> = [
    { id: 'basic', zh: '基本信息', en: 'Basic', icon: 'edit' },
    { id: 'icon', zh: '图标', en: 'Icon', icon: 'grid' },
    { id: 'advanced', zh: '高级设置', en: 'Advanced', icon: 'settings' },
  ];

  const typeOptions: Array<{
    id: MenuType;
    zh: string;
    en: string;
    desc_zh: string;
    desc_en: string;
    icon: ClaudeIconName;
    tone: Tone;
  }> = [
    {
      id: 'group',
      zh: '分组',
      en: 'Group',
      desc_zh: '仅用于组织,不可跳转',
      desc_en: 'Groups children, not navigable',
      icon: 'org',
      tone: 'info',
    },
    {
      id: 'menu',
      zh: '菜单',
      en: 'Menu',
      desc_zh: '普通页面入口',
      desc_en: 'Ordinary page entry',
      icon: 'board',
      tone: 'brand',
    },
    {
      id: 'action',
      zh: '按钮',
      en: 'Action',
      desc_zh: '按钮级权限标识',
      desc_en: 'Action-level permission',
      icon: 'key',
      tone: 'success',
    },
  ];

  const statusOptions: Array<{ id: MenuStatus; zh: string; en: string; tone: Tone }> = [
    { id: 'active', zh: '启用', en: 'Active', tone: 'success' },
    { id: 'disabled', zh: '停用', en: 'Disabled', tone: 'danger' },
    { id: 'hidden', zh: '隐藏', en: 'Hidden', tone: 'warning' },
  ];

  return createPortal(
    <>
      <div className="fdrawer__mask" onClick={onClose} />
      <aside className="fdrawer" style={{ width: 540 }}>
        <header className="fdrawer__header">
          <div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>{title}</h3>
            {isChild && parent && (
              <div
                style={{
                  fontSize: 11,
                  color: 'var(--fg-subtle)',
                  marginTop: 4,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  fontFamily: 'var(--font-mono)',
                }}
              >
                <ClaudeIcon name="org" size={10} /> {parent.path}
              </div>
            )}
          </div>
          <button type="button" className="btn btn--ghost btn--icon btn--sm" onClick={onClose}>
            <ClaudeIcon name="x" size={14} />
          </button>
        </header>

        <div style={{ padding: '0 20px', borderBottom: '1px solid var(--border)' }}>
          <div className="tabs" style={{ marginBottom: 0 }}>
            {tabs.map((tb) => (
              <button
                key={tb.id}
                type="button"
                className={'tabs__btn' + (activeTab === tb.id ? ' tabs__btn--active' : '')}
                onClick={() => setActiveTab(tb.id)}
              >
                <ClaudeIcon name={tb.icon} size={12} /> {lang === 'zh' ? tb.zh : tb.en}
              </button>
            ))}
          </div>
        </div>

        <div className="fdrawer__body">
          {activeTab === 'basic' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div>
                  <label className="form-label">
                    {lang === 'zh' ? '名称(中)' : 'Name (ZH)'} <span style={{ color: 'var(--danger)' }}>*</span>
                  </label>
                  <input
                    className="input"
                    style={{ width: '100%' }}
                    value={form.name_zh}
                    onChange={(e) => update('name_zh', e.target.value)}
                    placeholder={lang === 'zh' ? '例如:成员管理' : ''}
                  />
                </div>
                <div>
                  <label className="form-label">
                    {lang === 'zh' ? '名称(英)' : 'Name (EN)'} <span style={{ color: 'var(--danger)' }}>*</span>
                  </label>
                  <input
                    className="input"
                    style={{ width: '100%' }}
                    value={form.name_en}
                    onChange={(e) => update('name_en', e.target.value)}
                    placeholder="e.g. Members"
                  />
                </div>
              </div>

              <div>
                <label className="form-label">
                  {lang === 'zh' ? '类型' : 'Type'} <span style={{ color: 'var(--danger)' }}>*</span>
                </label>
                <div className="type-picker">
                  {typeOptions.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      className={'type-card' + (form.type === o.id ? ' type-card--active' : '')}
                      onClick={() => update('type', o.id)}
                    >
                      <div
                        className="type-card__icon"
                        style={{ background: `var(--${o.tone}-bg)`, color: `var(--${o.tone})` }}
                      >
                        <ClaudeIcon name={o.icon} size={14} />
                      </div>
                      <div style={{ flex: 1, textAlign: 'left' }}>
                        <div style={{ fontSize: 13, fontWeight: 500 }}>{lang === 'zh' ? o.zh : o.en}</div>
                        <div style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>
                          {lang === 'zh' ? o.desc_zh : o.desc_en}
                        </div>
                      </div>
                      {form.type === o.id && <ClaudeIcon name="check" size={13} style={{ color: 'var(--brand)' }} />}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="form-label">
                  {lang === 'zh' ? '路径' : 'Path'} <span style={{ color: 'var(--danger)' }}>*</span>
                </label>
                <input
                  className="input"
                  style={{ width: '100%', fontFamily: 'var(--font-mono)', fontSize: 13 }}
                  value={form.path}
                  onChange={(e) => update('path', e.target.value)}
                  placeholder="/org/members"
                />
                <div className="form-hint">
                  {lang === 'zh'
                    ? '路由路径,用于系统跳转。按钮类型可以为空或指向父路径。'
                    : 'Route path used for navigation. Actions may mirror the parent path.'}
                </div>
              </div>

              <div>
                <label className="form-label">
                  {lang === 'zh' ? '权限标识' : 'Permission key'} <span style={{ color: 'var(--danger)' }}>*</span>
                </label>
                <input
                  className="input"
                  style={{ width: '100%', fontFamily: 'var(--font-mono)', fontSize: 13 }}
                  value={form.perm}
                  onChange={(e) => update('perm', e.target.value)}
                  placeholder="org:member:view"
                />
                <div className="form-hint">
                  {lang === 'zh'
                    ? '用 : 分隔,支持通配符 *。用于权限校验与日志追踪。'
                    : 'Colon-separated. Supports * wildcard. Used in checks & logs.'}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'icon' && (
            <div>
              <label className="form-label">{lang === 'zh' ? '选择图标' : 'Pick an icon'}</label>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: 12,
                  background: 'var(--bg-sunken)',
                  borderRadius: 8,
                  marginBottom: 16,
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: 'var(--brand-bg)',
                    color: 'var(--brand)',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <ClaudeIcon name={form.icon} size={20} />
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{lang === 'zh' ? '当前图标' : 'Current icon'}</div>
                  <code style={{ fontSize: 11, color: 'var(--fg-muted)', fontFamily: 'var(--font-mono)' }}>
                    {form.icon}
                  </code>
                </div>
              </div>
              <div className="icon-grid">
                {MENU_ICON_PALETTE.map((name) => (
                  <button
                    key={name}
                    type="button"
                    className={'icon-tile' + (form.icon === name ? ' icon-tile--active' : '')}
                    onClick={() => update('icon', name)}
                    title={name}
                  >
                    <ClaudeIcon name={name} size={16} />
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'advanced' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <label className="form-label">{lang === 'zh' ? '状态' : 'Status'}</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {statusOptions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={
                        'status-pill' +
                        (form.status === s.id ? ` status-pill--active status-pill--${s.tone}` : '')
                      }
                      onClick={() => update('status', s.id)}
                    >
                      <span className="swatch" style={{ background: `var(--${s.tone})` }} />
                      {lang === 'zh' ? s.zh : s.en}
                    </button>
                  ))}
                </div>
                <div className="form-hint">
                  {form.status === 'active' && (lang === 'zh' ? '菜单正常显示且可访问' : 'Menu is visible and accessible')}
                  {form.status === 'disabled' && (lang === 'zh' ? '菜单显示但不可点击,灰色态' : 'Menu is shown but disabled')}
                  {form.status === 'hidden' &&
                    (lang === 'zh' ? '菜单对所有角色隐藏,但路由仍然可访问' : 'Hidden from all roles, route remains accessible')}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div>
                  <label className="form-label">{lang === 'zh' ? '排序' : 'Order'}</label>
                  <input
                    type="number"
                    className="input"
                    style={{ width: '100%', fontFamily: 'var(--font-mono)' }}
                    value={form.order}
                    onChange={(e) => update('order', parseInt(e.target.value, 10) || 0)}
                  />
                  <div className="form-hint">
                    {lang === 'zh' ? '同级菜单排序,数字越小越靠前' : 'Lower number = higher'}
                  </div>
                </div>
                <div>
                  <label className="form-label">{lang === 'zh' ? '打开方式' : 'Open in'}</label>
                  <select className="select" style={{ width: '100%' }} defaultValue="inline">
                    <option value="inline">{lang === 'zh' ? '当前页 (SPA)' : 'Inline (SPA)'}</option>
                    <option value="blank">{lang === 'zh' ? '新标签页' : 'New tab'}</option>
                    <option value="modal">{lang === 'zh' ? '弹窗' : 'Modal'}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="form-label">{lang === 'zh' ? '可见角色' : 'Visible to roles'}</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {DATA.ROLES.map((r) => (
                    <label key={r.id} className="check-chip">
                      <input type="checkbox" defaultChecked={r.id <= 3} />
                      <span>{lang === 'zh' ? r.name_zh : r.name_en}</span>
                    </label>
                  ))}
                </div>
                <div className="form-hint">
                  {lang === 'zh'
                    ? '不勾选则使用权限标识自动推断'
                    : 'If none selected, permission key is used automatically'}
                </div>
              </div>

              <div>
                <label className="form-label">{lang === 'zh' ? '描述' : 'Description'}</label>
                <textarea
                  className="input"
                  style={{ width: '100%', minHeight: 72, resize: 'vertical', padding: 10 }}
                  placeholder={lang === 'zh' ? '可选。说明这个菜单的用途…' : 'Optional. Describe the purpose of this menu…'}
                />
              </div>
            </div>
          )}
        </div>

        <footer className="fdrawer__footer">
          {isEdit && node && (
            <div style={{ flex: 1, fontSize: 11, color: 'var(--fg-subtle)', fontFamily: 'var(--font-mono)' }}>
              ID: {node.id}
            </div>
          )}
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            {lang === 'zh' ? '取消' : 'Cancel'}
          </button>
          <button type="button" className="btn btn--primary" disabled={!valid} onClick={() => onSave(form)}>
            <ClaudeIcon name="check" size={13} />{' '}
            {isEdit ? (lang === 'zh' ? '保存修改' : 'Save changes') : lang === 'zh' ? '创建' : 'Create'}
          </button>
        </footer>
      </aside>
    </>,
    document.body,
  );
}
