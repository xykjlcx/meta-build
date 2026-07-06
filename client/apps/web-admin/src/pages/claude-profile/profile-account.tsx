// 1:1 翻译自 claude-design-test01/components/profile.jsx: ProfileAccount
// 账号与安全：密码 / 2FA / 邮件提醒 / 新设备提醒 / API Token

import { useState } from 'react';
import { ClaudeIcon, type ClaudeIconName } from '../../components/claude-icon';

interface ProfileAccountProps {
  onChangePassword?: () => void;
}

interface SecRow {
  icon: ClaudeIconName;
  title: string;
  desc: string;
  action: React.ReactNode;
}

export function ProfileAccount({ onChangePassword }: ProfileAccountProps) {
  const [twoFa, setTwoFa] = useState(true);
  const [emailNotif, setEmailNotif] = useState(true);
  const [loginAlerts, setLoginAlerts] = useState(false);

  const rows: SecRow[] = [
    {
      icon: 'lock',
      title: '登录密码',
      desc: '建议每 90 天更换一次',
      action: (
        <button type="button" className="btn btn--secondary btn--sm" onClick={onChangePassword}>
          <ClaudeIcon name="key" size={12} /> 修改
        </button>
      ),
    },
    {
      icon: 'shield',
      title: '双重验证 (2FA)',
      desc: '已启用：认证器 App · 推荐保持开启',
      action: (
        <button
          type="button"
          className={`profile__switch${twoFa ? ' profile__switch--on' : ''}`}
          onClick={() => setTwoFa((v) => !v)}
          aria-pressed={twoFa}
          aria-label="双重验证"
        />
      ),
    },
    {
      icon: 'mail',
      title: '安全邮件提醒',
      desc: '异常登录、密码修改时发送邮件',
      action: (
        <button
          type="button"
          className={`profile__switch${emailNotif ? ' profile__switch--on' : ''}`}
          onClick={() => setEmailNotif((v) => !v)}
          aria-pressed={emailNotif}
          aria-label="安全邮件提醒"
        />
      ),
    },
    {
      icon: 'bell',
      title: '新设备登录提醒',
      desc: '新设备首次登录时发送通知',
      action: (
        <button
          type="button"
          className={`profile__switch${loginAlerts ? ' profile__switch--on' : ''}`}
          onClick={() => setLoginAlerts((v) => !v)}
          aria-pressed={loginAlerts}
          aria-label="新设备登录提醒"
        />
      ),
    },
    {
      icon: 'key',
      title: 'API 访问令牌',
      desc: '管理个人 API Token',
      action: (
        <button type="button" className="btn btn--secondary btn--sm">
          <ClaudeIcon name="chevron_right" size={12} />
        </button>
      ),
    },
  ];

  return (
    <div className="profile__card">
      <div className="profile__card-head">
        <h3>
          <ClaudeIcon name="shield" size={14} /> 账号与安全
        </h3>
      </div>
      {rows.map((r) => (
        <div className="profile__sec-row" key={r.title}>
          <div className="profile__sec-row-icon">
            <ClaudeIcon name={r.icon} size={15} />
          </div>
          <div className="profile__sec-row-info">
            <div className="profile__sec-row-title">{r.title}</div>
            <div className="profile__sec-row-desc">{r.desc}</div>
          </div>
          {r.action}
        </div>
      ))}
    </div>
  );
}
