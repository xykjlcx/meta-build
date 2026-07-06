// 公告编辑器 — 从 prototype announcements_editor.jsx AnnouncementEditor 1:1 移植
// 全屏覆盖层，包含 markdown 编辑 + inspector 面板

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ClaudeIcon as Icon } from '../../components/claude-icon';
import type { ClaudeIconName } from '../../components/claude-icon';
import { CATEGORIES, CHANNELS, COVER_TONES, PRIORITIES } from './constants';
import { getCategory, renderMarkdown } from './helpers';
import type { AnnItem, AudienceConfig, EditorFormData } from './types';

interface Props {
  /** 编辑时传入已有 item，新建时为 null/undefined */
  seed?: AnnItem | null;
  onCancel: () => void;
  onSaveDraft: (data: EditorFormData) => void;
  onPublish: (data: EditorFormData) => void;
}

// ---- 受众选择器 Modal ----
interface AudiencePickerProps {
  audience: AudienceConfig;
  onChange: (a: AudienceConfig) => void;
  onClose: () => void;
}

function AudiencePickerModal({ audience, onChange, onClose }: AudiencePickerProps) {
  const [local, setLocal] = useState<AudienceConfig>(audience);
  const [pickerTab, setPickerTab] = useState<'depts' | 'roles'>('depts');
  const [q, setQ] = useState('');

  // 简化实现：直接输入部门/角色 id（后端字段无名称数据，仅展示 id 层）
  const addDept = (id: number) => {
    if (local.depts.includes(id)) return;
    setLocal({ ...local, depts: [...local.depts, id] });
  };
  const removeDept = (id: number) =>
    setLocal({ ...local, depts: local.depts.filter((x) => x !== id) });
  const addRole = (id: number) => {
    if (local.roles.includes(id)) return;
    setLocal({ ...local, roles: [...local.roles, id] });
  };
  const removeRole = (id: number) =>
    setLocal({ ...local, roles: local.roles.filter((x) => x !== id) });

  const handleConfirm = () => {
    onChange(local);
    onClose();
  };

  return createPortal(
    // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop dismiss is supplementary; close button handles keyboard
    <div className="modal-backdrop" onClick={onClose}>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: click stop-propagation only; children are keyboard accessible */}
      <div className="modal-dialog modal-dialog--lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-dialog__head">
          <h3>选择发送对象</h3>
          <button className="btn btn--ghost btn--sm btn--icon" type="button" onClick={onClose}>
            <Icon name="x" size={13} />
          </button>
        </div>
        <div className="modal-dialog__body" style={{ padding: 0 }}>
          <div className="picker-tabs">
            <button
              type="button"
              className={`picker-tab${pickerTab === 'depts' ? ' picker-tab--active' : ''}`}
              onClick={() => setPickerTab('depts')}
            >
              <Icon name="building" size={12} /> 部门
              <span className="picker-tab__count">{local.depts.length}</span>
            </button>
            <button
              type="button"
              className={`picker-tab${pickerTab === 'roles' ? ' picker-tab--active' : ''}`}
              onClick={() => setPickerTab('roles')}
            >
              <Icon name="shield" size={12} /> 角色
              <span className="picker-tab__count">{local.roles.length}</span>
            </button>
          </div>
          <div style={{ padding: 14, borderBottom: '1px solid var(--border)' }}>
            <div className="input-wrap" style={{ width: '100%' }}>
              <Icon name="search" />
              <input
                className="input input--with-icon"
                style={{ width: '100%' }}
                placeholder={pickerTab === 'depts' ? '输入部门 ID…' : '输入角色 ID…'}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const id = Number(q.trim());
                    if (id > 0) {
                      pickerTab === 'depts' ? addDept(id) : addRole(id);
                      setQ('');
                    }
                  }
                }}
              />
            </div>
            <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 4 }}>
              输入 ID 后按 Enter 添加
            </div>
          </div>
          <div className="picker-body" style={{ padding: 12 }}>
            {pickerTab === 'depts' ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {local.depts.length === 0 && (
                  <span style={{ fontSize: 12, color: 'var(--fg-subtle)' }}>尚未选择部门</span>
                )}
                {local.depts.map((id) => (
                  <span key={id} className="audience-chip audience-chip--dept">
                    <Icon name="building" size={11} />
                    部门 #{id}
                    <button type="button" onClick={() => removeDept(id)}>
                      <Icon name="x" size={10} />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {local.roles.length === 0 && (
                  <span style={{ fontSize: 12, color: 'var(--fg-subtle)' }}>尚未选择角色</span>
                )}
                {local.roles.map((id) => (
                  <span key={id} className="audience-chip audience-chip--role">
                    <Icon name="shield" size={11} />
                    角色 #{id}
                    <button type="button" onClick={() => removeRole(id)}>
                      <Icon name="x" size={10} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="modal-dialog__foot">
          <div style={{ fontSize: 12, color: 'var(--fg-muted)' }}>
            已选 {local.depts.length} 个部门 · {local.roles.length} 个角色
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => setLocal({ ...local, depts: [], roles: [] })}
            >
              清空
            </button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={onClose}>
              取消
            </button>
            <button type="button" className="btn btn--primary btn--sm" onClick={handleConfirm}>
              <Icon name="check" size={12} /> 确认
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ---- 主编辑器 ----
export function AnnouncementEditor({ seed, onCancel, onSaveDraft, onPublish }: Props) {
  const isEdit = !!seed;
  const [title, setTitle] = useState(seed?.title ?? '');
  const [content, setContent] = useState(seed?.content ?? '');
  const [category, setCategory] = useState(seed?.category ?? 'product');
  const [priority, setPriority] = useState(seed?.priority ?? 'normal');
  const [coverTone, setCoverTone] = useState(seed?.cover_tone ?? '#D97757');
  const [audience, setAudience] = useState<AudienceConfig>(
    seed?.audience ?? { type: 'all', roles: [], depts: [] },
  );
  const [channels, setChannels] = useState<string[]>(seed?.channels ?? ['inapp', 'email']);
  const [scheduledAt, setScheduledAt] = useState(seed?.scheduled_at ?? '');
  const [expiresAt, setExpiresAt] = useState(seed?.expires_at ?? '');
  const [pinned, setPinned] = useState(seed?.pinned ?? false);
  const [mode, setMode] = useState<'split' | 'write' | 'preview'>('split');
  const [inspector, setInspector] = useState<'publish' | 'audience' | 'channels'>('publish');
  const [showAudiencePicker, setShowAudiencePicker] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const previewHtml = useMemo(() => renderMarkdown(content), [content]);

  // Esc 关闭（编辑器挂在 body，全局键监听不影响其他组件）
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onCancel]);

  const insertMd = (before: string, after = '', placeholder = '') => {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const sel = content.slice(start, end) || placeholder;
    const next = content.slice(0, start) + before + sel + after + content.slice(end);
    setContent(next);
    setTimeout(() => {
      ta.focus();
      const pos = start + before.length + sel.length;
      ta.setSelectionRange(pos, pos);
    }, 0);
  };

  const toolbarActions = [
    { label: 'H1', text: 'H1', do: () => insertMd('# ', '', '标题') },
    { label: 'H2', text: 'H2', do: () => insertMd('## ', '', '标题') },
    { label: 'H3', text: 'H3', do: () => insertMd('### ', '', '标题') },
    { label: 'divider-1' },
    { label: 'Bold', icon: 'bold', do: () => insertMd('**', '**', '加粗') },
    { label: 'Italic', icon: 'italic', do: () => insertMd('*', '*', '斜体') },
    { label: 'Code', icon: 'code', do: () => insertMd('`', '`', 'code') },
    { label: 'divider-2' },
    { label: 'List', icon: 'list_ul', do: () => insertMd('\n- ', '', '列表项') },
    { label: 'OL', icon: 'list_ol', do: () => insertMd('\n1. ', '', '列表项') },
    { label: 'Quote', icon: 'quote', do: () => insertMd('\n> ', '', '引用文字') },
    { label: 'divider-3' },
    { label: 'Link', icon: 'link', do: () => insertMd('[', '](https://)', '链接文字') },
    { label: 'Image', icon: 'image', do: () => insertMd('![', '](https://)', '替代文字') },
    { label: 'HR', icon: 'minus', do: () => insertMd('\n\n---\n\n') },
    {
      label: 'Table',
      icon: 'table',
      do: () => insertMd('\n\n| A | B | C |\n| --- | --- | --- |\n| 1 | 2 | 3 |\n\n'),
    },
  ] as const;

  const canSubmit = title.trim().length > 0 && content.trim().length > 0;

  const buildData = (): EditorFormData => ({
    title,
    content,
    category,
    priority,
    cover_tone: coverTone,
    audience,
    channels,
    scheduled_at: scheduledAt,
    expires_at: expiresAt,
    pinned,
  });

  const catInfo = getCategory(category);

  return createPortal(
    <div className="editor-overlay">
      {/* Floating close button — 无论父级 stacking context 如何都始终可见 */}
      <button
        type="button"
        className="editor-close-fab"
        onClick={onCancel}
        aria-label="关闭"
        title="关闭 (Esc)"
      >
        <Icon name="x" size={16} />
      </button>
      {/* Top bar */}
      <div className="editor-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
          <button className="btn btn--ghost btn--sm" type="button" onClick={onCancel}>
            <Icon name="x" size={14} />
          </button>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: 11,
                color: 'var(--fg-subtle)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              {isEdit ? '编辑公告' : '新建公告'}
            </div>
            <div
              style={{
                fontSize: 13,
                fontWeight: 500,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {title || '未命名公告'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className="editor-mode">
            <button
              type="button"
              className={`editor-mode__btn${mode === 'write' ? ' editor-mode__btn--active' : ''}`}
              onClick={() => setMode('write')}
              title="仅编辑"
            >
              <Icon name="edit" size={12} />
            </button>
            <button
              type="button"
              className={`editor-mode__btn${mode === 'split' ? ' editor-mode__btn--active' : ''}`}
              onClick={() => setMode('split')}
              title="分栏"
            >
              <Icon name="columns" size={12} />
            </button>
            <button
              type="button"
              className={`editor-mode__btn${mode === 'preview' ? ' editor-mode__btn--active' : ''}`}
              onClick={() => setMode('preview')}
              title="仅预览"
            >
              <Icon name="eye" size={12} />
            </button>
          </div>
          <div style={{ width: 1, height: 22, background: 'var(--border)' }} />
          <button
            className="btn btn--secondary btn--sm"
            type="button"
            onClick={() => onSaveDraft(buildData())}
            disabled={!canSubmit}
          >
            <Icon name="save" size={12} /> 存草稿
          </button>
          <button
            className="btn btn--primary btn--sm"
            type="button"
            onClick={() => onPublish(buildData())}
            disabled={!canSubmit}
          >
            <Icon name="send" size={12} />
            {scheduledAt ? '定时发布' : '立即发布'}
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="editor-body">
        {/* Canvas */}
        <div className="editor-canvas">
          {/* Title / summary strip */}
          <div className="editor-meta-strip">
            <div className="editor-meta-strip__cover" style={{ background: coverTone }}>
              <Icon name={catInfo.icon as ClaudeIconName} size={20} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <input
                className="editor-title"
                placeholder="公告标题…"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
          </div>

          {/* Quick pills */}
          <div className="editor-pills">
            <span
              style={{
                fontSize: 11,
                color: 'var(--fg-subtle)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginRight: 4,
              }}
            >
              分类
            </span>
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`editor-pill${category === c.id ? ' editor-pill--active' : ''}`}
                onClick={() => setCategory(c.id)}
              >
                <Icon name={c.icon as ClaudeIconName} size={11} />
                {c.zh}
              </button>
            ))}
            <div style={{ width: 1, height: 18, background: 'var(--border)', margin: '0 6px' }} />
            <span
              style={{
                fontSize: 11,
                color: 'var(--fg-subtle)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginRight: 4,
              }}
            >
              优先级
            </span>
            {PRIORITIES.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`editor-pill${priority === p.id ? ' editor-pill--active' : ''}`}
                onClick={() => setPriority(p.id)}
              >
                <span className={`prio__dot prio__dot--${p.tone}`} />
                {p.zh}
              </button>
            ))}
            <div style={{ width: 1, height: 18, background: 'var(--border)', margin: '0 6px' }} />
            <span
              style={{
                fontSize: 11,
                color: 'var(--fg-subtle)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginRight: 4,
              }}
            >
              封面
            </span>
            {COVER_TONES.map((c) => (
              <button
                key={c}
                type="button"
                className={`swatch${coverTone === c ? ' swatch--active' : ''}`}
                style={{ background: c }}
                onClick={() => setCoverTone(c)}
              />
            ))}
          </div>

          {/* Markdown toolbar */}
          {mode !== 'preview' && (
            <div className="md-toolbar">
              {toolbarActions.map((a) =>
                !('do' in a) ? (
                  <span key={a.label} className="md-toolbar__div" />
                ) : (
                  <button
                    key={a.label}
                    type="button"
                    className="md-toolbar__btn"
                    onClick={a.do}
                    title={a.label}
                  >
                    {'icon' in a ? (
                      <Icon name={a.icon as ClaudeIconName} size={13} />
                    ) : (
                      <span style={{ fontSize: 11, fontWeight: 600 }}>
                        {'text' in a ? a.text : ''}
                      </span>
                    )}
                  </button>
                ),
              )}
              <div
                style={{
                  marginLeft: 'auto',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  fontSize: 11,
                  color: 'var(--fg-subtle)',
                }}
              >
                <span>{content.length} 字符</span>
                <span>·</span>
                <span>{Math.max(1, Math.ceil(content.length / 400))} 分钟阅读</span>
              </div>
            </div>
          )}

          {/* Split editor */}
          <div className={`md-split md-split--${mode}`}>
            {(mode === 'write' || mode === 'split') && (
              <textarea
                ref={textareaRef}
                className="md-textarea"
                placeholder="# 从这里开始写你的公告&#10;&#10;支持 **Markdown** 语法：&#10;&#10;- 列表&#10;- **加粗** / *斜体*&#10;- [链接](https://)&#10;- `代码`"
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
            )}
            {(mode === 'preview' || mode === 'split') && (
              <div className="md-preview">
                {content ? (
                  <article
                    className="md-body"
                    // biome-ignore lint/security/noDangerouslySetInnerHtml: 由 renderMarkdown 安全处理
                    dangerouslySetInnerHTML={{ __html: previewHtml }}
                  />
                ) : (
                  <div
                    style={{
                      color: 'var(--fg-subtle)',
                      fontSize: 13,
                      textAlign: 'center',
                      padding: '40px 0',
                    }}
                  >
                    预览区 · 开始输入后显示
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Inspector */}
        <aside className="editor-inspector">
          <div className="editor-inspector__tabs">
            <button
              type="button"
              className={`ei-tab${inspector === 'publish' ? ' ei-tab--active' : ''}`}
              onClick={() => setInspector('publish')}
            >
              <Icon name="send" size={12} /> 发布
            </button>
            <button
              type="button"
              className={`ei-tab${inspector === 'audience' ? ' ei-tab--active' : ''}`}
              onClick={() => setInspector('audience')}
            >
              <Icon name="users" size={12} /> 对象
            </button>
            <button
              type="button"
              className={`ei-tab${inspector === 'channels' ? ' ei-tab--active' : ''}`}
              onClick={() => setInspector('channels')}
            >
              <Icon name="msg" size={12} /> 渠道
            </button>
          </div>

          <div className="editor-inspector__body">
            {inspector === 'publish' && (
              <>
                <section className="ei-section">
                  <div className="ei-label">置顶</div>
                  <div className="ei-checkbox-row">
                    {/* biome-ignore lint/a11y/useSemanticElements: custom styled checkbox div per prototype design */}
                    <div
                      role="button"
                      tabIndex={0}
                      className={`checkbox${pinned ? ' checkbox--checked' : ''}`}
                      onClick={() => setPinned(!pinned)}
                      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setPinned(!pinned)}
                    >
                      {pinned && <Icon name="check" size={10} style={{ color: 'white' }} />}
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>置顶公告</div>
                      <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 2 }}>
                        显示在员工主页顶部
                      </div>
                    </div>
                  </div>
                </section>

                <section className="ei-section">
                  <div className="ei-label">定时发布</div>
                  <p className="ei-hint">留空则立即发布。建议避开下班时段。</p>
                  <input
                    className="input"
                    type="datetime-local"
                    value={scheduledAt ? scheduledAt.replace(' ', 'T') : ''}
                    onChange={(e) =>
                      setScheduledAt(e.target.value ? e.target.value.replace('T', ' ') : '')
                    }
                  />
                </section>
                <section className="ei-section">
                  <div className="ei-label">过期时间</div>
                  <p className="ei-hint">过期后自动从员工首页隐藏</p>
                  <input
                    className="input"
                    type="date"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                  />
                </section>

                <section className="ei-section">
                  <div className="ei-label">发布预检</div>
                  <div className="ei-checklist">
                    <div className={`ei-check${title ? ' ei-check--ok' : ''}`}>
                      <Icon name={title ? 'check_circle' : 'circle'} size={14} />
                      <span>标题已填写</span>
                    </div>
                    <div className={`ei-check${content ? ' ei-check--ok' : ''}`}>
                      <Icon name={content ? 'check_circle' : 'circle'} size={14} />
                      <span>正文不为空</span>
                    </div>
                    <div className={`ei-check${channels.length ? ' ei-check--ok' : ''}`}>
                      <Icon name={channels.length ? 'check_circle' : 'circle'} size={14} />
                      <span>已选 {channels.length} 个推送渠道</span>
                    </div>
                  </div>
                </section>
              </>
            )}

            {inspector === 'audience' && (
              <>
                <section className="ei-section">
                  <div className="ei-label">发送对象</div>
                  <div className="audience-select">
                    <button
                      type="button"
                      className={`audience-select__opt${audience.type === 'all' ? ' audience-select__opt--active' : ''}`}
                      onClick={() => setAudience({ type: 'all', roles: [], depts: [] })}
                    >
                      <Icon name="globe" size={14} />
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 500 }}>全员</div>
                        <div style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>所有员工</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      className={`audience-select__opt${audience.type === 'custom' ? ' audience-select__opt--active' : ''}`}
                      onClick={() => setAudience({ ...audience, type: 'custom' })}
                    >
                      <Icon name="filter" size={14} />
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 500 }}>按部门 / 角色</div>
                        <div style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>
                          精确选择目标人群
                        </div>
                      </div>
                    </button>
                  </div>
                </section>

                {audience.type === 'custom' && (
                  <section className="ei-section">
                    <div className="ei-label">已选对象</div>
                    <div className="audience-chips">
                      {audience.depts.map((id) => (
                        <span key={`d-${id}`} className="audience-chip audience-chip--dept">
                          <Icon name="building" size={11} />
                          部门 #{id}
                          <button
                            type="button"
                            onClick={() =>
                              setAudience({
                                ...audience,
                                depts: audience.depts.filter((x) => x !== id),
                              })
                            }
                          >
                            <Icon name="x" size={10} />
                          </button>
                        </span>
                      ))}
                      {audience.roles.map((id) => (
                        <span key={`r-${id}`} className="audience-chip audience-chip--role">
                          <Icon name="shield" size={11} />
                          角色 #{id}
                          <button
                            type="button"
                            onClick={() =>
                              setAudience({
                                ...audience,
                                roles: audience.roles.filter((x) => x !== id),
                              })
                            }
                          >
                            <Icon name="x" size={10} />
                          </button>
                        </span>
                      ))}
                      {audience.depts.length === 0 && audience.roles.length === 0 && (
                        <span style={{ fontSize: 12, color: 'var(--fg-subtle)' }}>
                          尚未选择，点击下方添加
                        </span>
                      )}
                    </div>
                    <button
                      className="btn btn--secondary btn--sm"
                      type="button"
                      style={{ width: '100%', marginTop: 10 }}
                      onClick={() => setShowAudiencePicker(true)}
                    >
                      <Icon name="plus" size={12} />
                      选择部门 / 角色
                    </button>
                  </section>
                )}

                <section className="ei-section ei-section--highlight">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        fontSize: 28,
                        fontWeight: 600,
                        fontFamily: 'var(--font-mono)',
                        color: 'var(--brand)',
                      }}
                    >
                      {audience.type === 'all'
                        ? '全员'
                        : `${audience.depts.length + audience.roles.length} 组`}
                    </div>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 500 }}>发送对象</div>
                      <div style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>
                        {audience.type === 'all' ? '所有员工' : '按部门和角色筛选'}
                      </div>
                    </div>
                  </div>
                </section>
              </>
            )}

            {inspector === 'channels' && (
              <section className="ei-section">
                <div className="ei-label">推送渠道</div>
                <p className="ei-hint">选择用户如何收到这条公告的通知。</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {CHANNELS.map((ch) => {
                    const on = channels.includes(ch.id);
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        className={`channel-toggle${on ? ' channel-toggle--on' : ''}`}
                        onClick={() =>
                          setChannels(
                            on ? channels.filter((x) => x !== ch.id) : [...channels, ch.id],
                          )
                        }
                      >
                        <div className="channel-toggle__icon">
                          <Icon name={ch.icon as ClaudeIconName} size={14} />
                        </div>
                        <div style={{ flex: 1, textAlign: 'left' }}>
                          <div style={{ fontSize: 13, fontWeight: 500 }}>{ch.zh}</div>
                          <div style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>
                            {ch.id === 'inapp' && '站内消息中心'}
                            {ch.id === 'email' && '发送到员工企业邮箱'}
                            {ch.id === 'sms' && '仅紧急公告建议启用'}
                            {ch.id === 'push' && '移动 App 推送'}
                            {ch.id === 'top' && '员工首页顶部横幅'}
                          </div>
                        </div>
                        <div className={`toggle${on ? ' toggle--on' : ''}`}>
                          <div className="toggle__knob" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        </aside>
      </div>

      {showAudiencePicker && (
        <AudiencePickerModal
          audience={audience}
          onChange={setAudience}
          onClose={() => setShowAudiencePicker(false)}
        />
      )}
    </div>,
    document.body,
  );
}
