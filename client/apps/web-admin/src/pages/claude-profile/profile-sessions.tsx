// 1:1 翻译自 claude-design-test01/components/profile.jsx: ProfileSessions
// 登录设备列表（静态 mock 数据，后端暂未实现会话管理接口）

import { ClaudeIcon, type ClaudeIconName } from '../../components/claude-icon';

interface DeviceItem {
  icon: ClaudeIconName;
  name: string;
  loc: string;
  ip: string;
  time: string;
  current?: boolean;
}

const DEVICES: DeviceItem[] = [
  {
    icon: 'command',
    name: 'MacBook Pro · Chrome 122',
    loc: '北京',
    ip: '123.57.22.118',
    time: '当前会话',
    current: true,
  },
  {
    icon: 'phone',
    name: 'iPhone 15 · WeCom',
    loc: '北京',
    ip: '123.57.22.118',
    time: '2 小时前',
  },
  {
    icon: 'layout',
    name: 'iPad Air · Safari',
    loc: '上海',
    ip: '114.86.33.22',
    time: '昨天 18:40',
  },
  {
    icon: 'globe',
    name: 'Firefox · Windows',
    loc: '成都',
    ip: '182.150.9.201',
    time: '3 天前',
  },
];

export function ProfileSessions() {
  return (
    <div className="profile__card">
      <div className="profile__card-head">
        <h3>
          <ClaudeIcon name="globe" size={14} /> 登录设备
        </h3>
        <button
          type="button"
          className="btn btn--secondary btn--sm"
          style={{ color: 'var(--danger)' }}
        >
          <ClaudeIcon name="lock" size={12} /> 注销所有其它设备
        </button>
      </div>
      {DEVICES.map((d) => (
        <div className="profile__device" key={d.name}>
          <div className="profile__device-icon">
            <ClaudeIcon name={d.icon} size={15} />
          </div>
          <div className="profile__device-info">
            <div className="profile__device-name">
              {d.name}
              {d.current && <span className="profile__device-tag">当前</span>}
            </div>
            <div className="profile__device-meta">
              {d.loc} · {d.ip} · {d.time}
            </div>
          </div>
          {!d.current && (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              style={{ color: 'var(--danger)' }}
            >
              注销
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
