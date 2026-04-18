// Claude Design 风格的微信绑定页
// desktop prototype 无对应页面，自行设计，风格对齐 claude-dashboard / claude-members
// 数据对接：wechatBindingApi（直接调用 API 函数 + useWechatBindings / useUnbindWechat hook）

import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import {
  type WeChatBindingVo,
  useUnbindWechat,
  useWechatBindings,
  wechatBindingApi,
} from '@mb/api-sdk';

import { ClaudeIcon } from '../../components/claude-icon';

// ── 微信公众号图标（自定义 SVG，ClaudeIcon 没有 wechat 图标）──
function WechatMpIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <title>微信公众号</title>
      <path d="M9 12c0 1.1.9 2 2 2s2-.9 2-2-.9-2-2-2-2 .9-2 2z" />
      <path d="M21 12c0 4.97-4.03 9-9 9a8.96 8.96 0 0 1-5.27-1.7L3 21l1.7-3.73A8.96 8.96 0 0 1 3 12c0-4.97 4.03-9 9-9s9 4.03 9 9z" />
      <path d="M16 10c.55 0 1 .45 1 1v2a1 1 0 0 1-1 1" />
    </svg>
  );
}

// ── 微信小程序图标 ──
function WechatMiniIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <title>微信小程序</title>
      <rect x="5" y="2" width="14" height="20" rx="2" />
      <path d="M9 7h6" />
      <path d="M9 11h6" />
      <path d="M9 15h4" />
    </svg>
  );
}

// ── 平台定义 ──
interface PlatformDef {
  key: string;
  label: string;
  desc: string;
  icon: React.ReactNode;
  canBind: boolean; // 公众号可在 web 端发起 OAuth，小程序需在 App 环境
}

const PLATFORM_DEFS: PlatformDef[] = [
  {
    key: 'MP',
    label: '微信公众号',
    desc: '通过微信公众号接收通知消息，适用于工作日程、审批提醒等场景',
    icon: <WechatMpIcon />,
    canBind: true,
  },
  {
    key: 'MINI',
    label: '微信小程序',
    desc: '通过微信小程序接收订阅消息，请在微信客户端的小程序中操作绑定',
    icon: <WechatMiniIcon />,
    canBind: false,
  },
];

// ── 隐私说明条目 ──
const PRIVACY_ITEMS = [
  '绑定仅用于接收系统通知，不会读取您的微信消息',
  '我们不会向您的联系人发送任何消息',
  '可随时在此页面解绑，解绑后将停止推送通知',
] as const;

// ── 绑定状态卡片 ──
interface BindingCardProps {
  platform: PlatformDef;
  binding: WeChatBindingVo | undefined;
  onBind: () => void;
  onUnbind: (platform: string) => void;
  isBindLoading: boolean;
  isUnbindLoading: boolean;
}

function BindingCard({
  platform,
  binding,
  onBind,
  onUnbind,
  isBindLoading,
  isUnbindLoading,
}: BindingCardProps) {
  const isBound = !!binding;
  const boundAt = binding?.boundAt ? new Date(binding.boundAt).toLocaleDateString('zh-CN') : null;

  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      {/* 卡片头部：平台标识 + 绑定状态 badge */}
      <div className="card__header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: isBound ? 'var(--success-bg)' : 'var(--bg-sunken)',
              color: isBound ? 'var(--success)' : 'var(--fg-subtle)',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
              transition: 'all var(--dur-fast)',
            }}
          >
            {platform.icon}
          </div>
          <div>
            <h3 className="card__title">{platform.label}</h3>
            <p className="card__subtitle">{platform.desc}</p>
          </div>
        </div>
        {/* 状态 badge */}
        <span className={`badge badge--dot ${isBound ? 'badge--success' : 'badge--info'}`}>
          {isBound ? '已绑定' : '未绑定'}
        </span>
      </div>

      {/* 卡片内容：已绑定时展示账号信息，未绑定时展示操作区 */}
      <div className="card__body">
        {isBound && binding ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            {/* 账号信息 */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {/* 头像或首字母占位 */}
              {binding.avatarUrl ? (
                <img
                  src={binding.avatarUrl}
                  alt={binding.nickname ?? ''}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    objectFit: 'cover',
                  }}
                />
              ) : (
                <div className="avatar" style={{ background: 'var(--brand)', borderRadius: 8 }}>
                  {(binding.nickname ?? 'W').slice(0, 1)}
                </div>
              )}
              <div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>
                  {binding.nickname ?? '未知账号'}
                </div>
                {boundAt && (
                  <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 2 }}>
                    绑定于 {boundAt}
                  </div>
                )}
              </div>
            </div>
            {/* 解绑按钮 */}
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              style={{ color: 'var(--danger)' }}
              onClick={() => onUnbind(platform.key)}
              disabled={isUnbindLoading}
            >
              <ClaudeIcon name="x" size={12} />
              {isUnbindLoading ? '解绑中…' : '解绑'}
            </button>
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div style={{ fontSize: 13, color: 'var(--fg-muted)' }}>
              {platform.canBind
                ? '点击"绑定"后将跳转微信授权页面完成绑定'
                : '请在微信客户端的小程序中操作绑定'}
            </div>
            {platform.canBind ? (
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={onBind}
                disabled={isBindLoading}
              >
                <ClaudeIcon name="link" size={12} />
                {isBindLoading ? '跳转中…' : '绑定'}
              </button>
            ) : (
              <button type="button" className="btn btn--secondary btn--sm" disabled>
                <ClaudeIcon name="globe" size={12} />
                仅限小程序
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── 主页面 ──
export function ClaudeWechatBindPage() {
  const { t } = useTranslation('notice');

  // 绑定列表
  const { data: bindingsRaw, isLoading, refetch } = useWechatBindings();
  const bindings: WeChatBindingVo[] = Array.isArray(bindingsRaw) ? bindingsRaw : [];

  // 公众号绑定：点击触发，需要先获取 oauth state
  const [mpBindLoading, setMpBindLoading] = useState(false);

  // 解绑 mutation
  const { mutateAsync: doUnbind, isPending: isUnbindLoading } = useUnbindWechat();

  // 绑定公众号：获取 state → 拼接微信 OAuth URL → 跳转
  const handleBindMP = useCallback(async () => {
    setMpBindLoading(true);
    try {
      // 直接调用 API 函数，避免 TanStack Query hook enabled/refetch 的类型复杂性
      const stateMap = await wechatBindingApi.generateMpOauthState();
      const state = (stateMap as Record<string, string>).state ?? '';
      const appId = import.meta.env.VITE_WECHAT_MP_APP_ID ?? '';
      const redirectUri = encodeURIComponent(`${window.location.origin}/api/v1/wechat/bind-mp`);
      const authUrl = `https://open.weixin.qq.com/connect/oauth2/authorize?appid=${appId}&redirect_uri=${redirectUri}&response_type=code&scope=snsapi_userinfo&state=${state}#wechat_redirect`;
      window.location.href = authUrl;
    } catch {
      toast.error(t('wechatError.authUrlFailed'));
    } finally {
      setMpBindLoading(false);
    }
  }, [t]);

  // 解绑
  const handleUnbind = useCallback(
    async (platform: string) => {
      try {
        await doUnbind({ platform });
        toast.success('解绑成功');
        void refetch();
      } catch {
        toast.error(t('wechatError.unbindFailed'));
      }
    },
    [doUnbind, refetch, t],
  );

  return (
    <div className="page page-enter">
      {/* 面包屑 */}
      <div className="page__crumbs">
        <span>个人设置</span>
        <ClaudeIcon name="chevron_right" size={12} />
        <span>微信绑定</span>
      </div>

      {/* 页面标题区 */}
      <div className="page__header">
        <div>
          <h1 className="page__title">微信账号绑定</h1>
          <p className="page__desc">
            绑定微信后可通过公众号、小程序接收审批提醒、消息通知等系统消息
          </p>
        </div>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={() => void refetch()}
          disabled={isLoading}
        >
          <ClaudeIcon name="activity" size={13} />
          {isLoading ? '刷新中…' : '刷新状态'}
        </button>
      </div>

      {/* 提示横幅：OAuth 跳转说明 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '10px 16px',
          borderRadius: 'var(--radius-md)',
          background: 'var(--info-bg)',
          color: 'var(--info)',
          fontSize: 13,
          marginBottom: 16,
          border: '1px solid color-mix(in oklch, var(--info), transparent 70%)',
        }}
      >
        <ClaudeIcon name="help" size={14} style={{ flexShrink: 0 }} />
        <span>
          绑定公众号需跳转至微信授权页面，请确保当前设备已登录微信或可扫码授权。绑定后可随时解绑。
        </span>
      </div>

      {/* 平台卡片网格 */}
      {isLoading ? (
        <div className="grid grid-2" style={{ opacity: 0.5, pointerEvents: 'none' }}>
          {PLATFORM_DEFS.map((p) => (
            <div key={p.key} className="card" style={{ height: 140 }} />
          ))}
        </div>
      ) : (
        <div className="grid grid-2">
          {PLATFORM_DEFS.map((p) => {
            const binding = bindings.find((b) => b.platform === p.key);
            return (
              <BindingCard
                key={p.key}
                platform={p}
                binding={binding}
                onBind={handleBindMP}
                onUnbind={handleUnbind}
                isBindLoading={mpBindLoading}
                isUnbindLoading={isUnbindLoading}
              />
            );
          })}
        </div>
      )}

      {/* 底部说明 */}
      <div
        style={{
          marginTop: 24,
          padding: '14px 20px',
          borderRadius: 'var(--radius-md)',
          background: 'var(--bg-sunken)',
          border: '1px solid var(--border)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--fg-muted)',
            marginBottom: 8,
          }}
        >
          <ClaudeIcon name="shield" size={12} />
          隐私与安全
        </div>
        <ul
          style={{
            margin: 0,
            padding: 0,
            listStyle: 'none',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          {PLATFORM_DEFS.length > 0 &&
            PRIVACY_ITEMS.map((text) => (
              <li
                key={text}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  color: 'var(--fg-subtle)',
                }}
              >
                <ClaudeIcon
                  name="check"
                  size={11}
                  style={{ color: 'var(--success)', flexShrink: 0 }}
                />
                {text}
              </li>
            ))}
        </ul>
      </div>
    </div>
  );
}
