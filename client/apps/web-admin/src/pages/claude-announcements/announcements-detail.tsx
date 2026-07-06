// 公告详情页 — 从 prototype announcements_list.jsx AnnouncementDetail 1:1 移植

import { ClaudeIcon as Icon } from '../../components/claude-icon';
import type { ClaudeIconName } from '../../components/claude-icon';
import { CHANNELS } from './constants';
import {
  authorColor,
  authorInitials,
  fmtDate,
  getCategory,
  getPriority,
  getStatus,
  renderMarkdown,
} from './helpers';
import type { AnnItem } from './types';

interface Props {
  item: AnnItem;
  loading?: boolean;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onTogglePin: () => void;
  onDuplicate: () => void;
  onPublish: () => void;
  onRevoke: () => void;
}

export function AnnouncementDetail({
  item,
  loading,
  onBack,
  onEdit,
  onDelete,
  onTogglePin,
  onDuplicate,
  onPublish,
  onRevoke,
}: Props) {
  if (loading) {
    return (
      <div
        className="page page-enter"
        style={{ padding: 48, textAlign: 'center', color: 'var(--fg-subtle)' }}
      >
        加载中…
      </div>
    );
  }

  const cat = getCategory(item.category);
  const prio = getPriority(item.priority);
  const st = getStatus(item.status);
  const readRate = item.stats.total_targets
    ? Math.round((item.stats.reads / item.stats.total_targets) * 100)
    : 0;
  const bodyHtml = renderMarkdown(item.content);

  return (
    <div className="page page-enter">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <button
          type="button"
          className="crumb-link"
          onClick={onBack}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 13 }}
        >
          <Icon name="chevron_left" size={13} />
          返回公告列表
        </button>
      </div>

      {item.pinned && (
        <div className="pin-banner">
          <Icon name="bookmark" size={13} />
          此公告已置顶，在员工主页首页显示
        </div>
      )}

      <div className="ann-detail-grid">
        {/* 主体 */}
        <div>
          {/* Hero */}
          <div className="ann-hero" style={{ borderTop: `3px solid ${item.cover_tone}` }}>
            <div className="ann-hero__meta">
              <span className={`badge badge--${cat.tone}`}>
                <Icon name={cat.icon as ClaudeIconName} size={10} />
                {cat.zh}
              </span>
              <span className={`prio prio--${prio.tone}`}>
                <span className="prio__dot" />
                {prio.zh}
              </span>
              <span className={`badge badge--${st.tone} badge--dot`}>{st.zh}</span>
              <span
                className="mono"
                style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--fg-subtle)' }}
              >
                #{item.id}
              </span>
            </div>

            <h1 className="ann-hero__title">{item.title}</h1>
            {item.summary && <p className="ann-hero__summary">{item.summary}</p>}

            <div className="ann-hero__strip">
              <div className="ann-hero__author">
                <div className="avatar avatar--lg" style={{ background: authorColor(item.author) }}>
                  {authorInitials(item.author)}
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{item.author}</div>
                  <div style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>
                    {item.status === 'published'
                      ? `发布于 ${fmtDate(item.published_at)}`
                      : item.scheduled_at
                        ? `定于 ${fmtDate(item.scheduled_at)} 发送`
                        : '尚未发布'}
                  </div>
                </div>
              </div>

              <div className="ann-hero__actions">
                <button className="btn btn--secondary btn--sm" type="button" onClick={onTogglePin}>
                  <Icon name="bookmark" size={12} />
                  {item.pinned ? '取消置顶' : '置顶'}
                </button>
                <button className="btn btn--secondary btn--sm" type="button" onClick={onDuplicate}>
                  <Icon name="copy" size={12} /> 复制
                </button>
                {item.status === 'draft' && (
                  <button className="btn btn--secondary btn--sm" type="button" onClick={onPublish}>
                    <Icon name="send" size={12} /> 发布
                  </button>
                )}
                {item.status === 'published' && (
                  <button className="btn btn--secondary btn--sm" type="button" onClick={onRevoke}>
                    <Icon name="inbox" size={12} /> 撤回
                  </button>
                )}
                <button className="btn btn--primary btn--sm" type="button" onClick={onEdit}>
                  <Icon name="edit" size={12} /> 编辑
                </button>
              </div>
            </div>
          </div>

          {/* 正文 */}
          {item.content ? (
            <article
              className="md-body"
              // biome-ignore lint/security/noDangerouslySetInnerHtml: 内容来自后端富文本或 markdown，由 renderMarkdown 安全处理
              dangerouslySetInnerHTML={{ __html: bodyHtml }}
            />
          ) : (
            <div
              className="card"
              style={{ padding: 32, textAlign: 'center', color: 'var(--fg-subtle)', fontSize: 13 }}
            >
              暂无正文内容
            </div>
          )}

          {/* 评论占位 */}
          <div className="card" style={{ padding: '20px', marginTop: 24 }}>
            <h3
              style={{
                margin: 0,
                fontSize: 14,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Icon name="msg" size={14} />
              评论 ({item.stats.comments})
            </h3>
            <p style={{ color: 'var(--fg-subtle)', fontSize: 13, marginTop: 12 }}>暂无评论</p>
          </div>
        </div>

        {/* 侧边栏 */}
        <aside className="ann-side">
          {/* 触达情况 */}
          <div className="card" style={{ padding: 18 }}>
            <div className="card-heading">
              <h3>
                <Icon name="chart" size={14} /> 触达情况
              </h3>
            </div>
            {item.status === 'published' ? (
              <>
                <div style={{ textAlign: 'center', marginBottom: 14 }}>
                  <div
                    style={{
                      fontSize: 36,
                      fontWeight: 600,
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--brand)',
                      lineHeight: 1,
                    }}
                  >
                    {readRate}%
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      color: 'var(--fg-subtle)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      marginTop: 4,
                    }}
                  >
                    阅读率
                  </div>
                </div>
                <dl className="kv" style={{ gridTemplateColumns: '1fr auto', fontSize: 12 }}>
                  <dt>浏览次数</dt>
                  <dd className="mono">{item.stats.views}</dd>
                  <dt>已读人数</dt>
                  <dd className="mono">
                    {item.stats.reads} / {item.stats.total_targets}
                  </dd>
                  <dt>评论</dt>
                  <dd className="mono">{item.stats.comments}</dd>
                  <dt>点赞</dt>
                  <dd className="mono">{item.stats.reactions}</dd>
                </dl>
              </>
            ) : (
              <p style={{ color: 'var(--fg-subtle)', fontSize: 12, margin: 0 }}>
                尚未发布，暂无数据
              </p>
            )}
          </div>

          {/* 推送渠道 */}
          <div className="card" style={{ padding: 18 }}>
            <div className="card-heading">
              <h3>
                <Icon name="msg" size={14} /> 推送渠道
              </h3>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {item.channels.map((cid) => {
                const ch = CHANNELS.find((c) => c.id === cid);
                if (!ch) return null;
                return (
                  <span key={cid} className="channel-chip">
                    <Icon name={ch.icon as ClaudeIconName} size={11} /> {ch.zh}
                  </span>
                );
              })}
            </div>
          </div>

          {/* 详细信息 */}
          <div className="card" style={{ padding: 18 }}>
            <div className="card-heading">
              <h3>
                <Icon name="settings" size={14} /> 详细信息
              </h3>
            </div>
            <dl className="kv" style={{ fontSize: 12 }}>
              <dt>编号</dt>
              <dd className="mono">#{item.id}</dd>
              <dt>创建人</dt>
              <dd>{item.author}</dd>
              <dt>过期时间</dt>
              <dd>
                {item.expires_at ?? <span style={{ color: 'var(--fg-subtle)' }}>永不过期</span>}
              </dd>
            </dl>

            <div
              style={{
                borderTop: '1px solid var(--border)',
                marginTop: 14,
                paddingTop: 14,
                display: 'flex',
                gap: 6,
              }}
            >
              <button
                className="btn btn--secondary btn--sm"
                type="button"
                onClick={onDelete}
                style={{ flex: 1, color: 'var(--danger)' }}
              >
                <Icon name="trash" size={12} /> 删除
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
