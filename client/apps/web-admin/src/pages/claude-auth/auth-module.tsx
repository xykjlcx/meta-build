// AuthModule —— 从 prototype auth.jsx 1:1 移植
// 单文件包含 login / register / forgot / change_password 四个 view
// view state 用 useState 切换，不引入子路由
// 语言/主题：useLanguage + useStyle（setColorMode）

import { useAuth, useLanguage, useStyle } from '@mb/app-shell';
import { usePutUserMePassword } from '@mb/api-sdk';
import { useNavigate } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ClaudeIcon as Icon } from '../../components/claude-icon';

// ============================================================
// 国际化字典（原型 AUTH_STRINGS 完整迁移）
// ============================================================
const AUTH_STRINGS = {
  zh: {
    welcome_back: '欢迎回来',
    login_subtitle: '登录你的管理后台账号，开启今天的工作。',
    password_login: '密码登录',
    sms_login: '短信验证码',
    qr_login: '扫码登录',
    account: '账号',
    account_ph: '手机号 / 邮箱 / 工号',
    password: '密码',
    password_ph: '请输入登录密码',
    phone: '手机号',
    phone_ph: '158 0611 9676',
    verify_code: '验证码',
    verify_ph: '6 位验证码',
    send_code: '获取验证码',
    resend: '重新发送',
    forgot_password: '忘记密码?',
    remember_me: '记住登录状态 · 30 天',
    sign_in: '登录',
    sign_up: '注册',
    or_continue: '或使用企业账号登录',
    no_account: '还没有账号?',
    have_account: '已有账号?',
    qr_hint: '请用手机 App 扫描二维码登录',
    qr_refresh: '刷新二维码',

    create_account: '创建账号',
    register_subtitle: '创建企业后台账号，30 天免费试用。',
    org_name: '企业 / 组织名称',
    org_name_ph: '例如：昕越科技',
    org_type: '组织类型',
    org_type_company: '公司',
    org_type_team: '团队',
    org_type_personal: '个人',
    full_name: '你的姓名',
    full_name_ph: '管理员姓名',
    email: '邮箱',
    optional: '选填',
    confirm_password: '确认密码',
    confirm_ph: '再次输入密码',
    agree_prefix: '我已阅读并同意',
    and: '与',
    terms: '服务条款',
    privacy: '隐私政策',
    help: '帮助中心',
    create_account_btn: '创建账号',

    forgot_title: '重置密码',
    forgot_subtitle: '我们会向你注册时使用的邮箱或手机号发送验证码。',
    step_verify: '身份验证',
    step_reset: '设置新密码',
    step_done: '完成',
    verify_method: '验证方式',
    by_email: '邮箱验证',
    by_sms: '短信验证',
    new_password: '新密码',
    reset_password: '重置密码',
    reset_done: '密码重置成功',
    reset_done_desc: '请使用新密码重新登录。',
    back_to_login: '返回登录',
    sent_to: '验证码已发送至',
    back: '返回',

    change_password_title: '修改密码',
    change_password_subtitle: '为了账号安全，定期更换密码是个好习惯。',
    current_password: '当前密码',
    pw_rules_title: '密码规则',
    pw_rule_len: '至少 8 位字符',
    pw_rule_case: '包含大小写字母',
    pw_rule_num: '包含数字',
    pw_rule_sym: '包含符号（推荐）',
    save_change: '保存修改',
    cancel: '取消',
    pw_changed: '密码已更新',
    pw_changed_desc: '你的密码已成功更新，其它设备会在下次使用时要求重新登录。',
    back_to_app: '返回应用',

    pw_enter: '请输入密码',
    pw_weak: '较弱',
    pw_fair: '一般',
    pw_good: '良好',
    pw_strong: '强',
    show: '显示',
    hide: '隐藏',
    err_required: '此项必填',
    err_email: '邮箱格式不正确',
    err_phone: '手机号格式不正确',
    err_pw_short: '密码至少 8 位',
    err_confirm: '两次密码不一致',
    err_agree: '请先同意服务条款',
    err_same: '新密码不能与当前密码相同',
  },
  en: {
    welcome_back: 'Welcome back',
    login_subtitle: 'Sign in to your admin account to get started.',
    password_login: 'Password',
    sms_login: 'SMS code',
    qr_login: 'QR code',
    account: 'Account',
    account_ph: 'Phone / Email / Employee ID',
    password: 'Password',
    password_ph: 'Enter your password',
    phone: 'Phone',
    phone_ph: '158 0611 9676',
    verify_code: 'Code',
    verify_ph: '6-digit code',
    send_code: 'Send code',
    resend: 'Resend',
    forgot_password: 'Forgot password?',
    remember_me: 'Remember me for 30 days',
    sign_in: 'Sign in',
    sign_up: 'Sign up',
    or_continue: 'or continue with SSO',
    no_account: "Don't have an account?",
    have_account: 'Already have an account?',
    qr_hint: 'Scan with the mobile app to sign in',
    qr_refresh: 'Refresh QR',

    create_account: 'Create account',
    register_subtitle: 'Create an admin account. 30-day free trial.',
    org_name: 'Organization name',
    org_name_ph: 'e.g. Acme Inc.',
    org_type: 'Organization type',
    org_type_company: 'Company',
    org_type_team: 'Team',
    org_type_personal: 'Personal',
    full_name: 'Your name',
    full_name_ph: 'Admin name',
    email: 'Email',
    optional: 'Optional',
    confirm_password: 'Confirm password',
    confirm_ph: 'Re-enter password',
    agree_prefix: 'I agree to the',
    and: 'and',
    terms: 'Terms',
    privacy: 'Privacy Policy',
    help: 'Help',
    create_account_btn: 'Create account',

    forgot_title: 'Reset password',
    forgot_subtitle: "We'll send a code to your registered email or phone.",
    step_verify: 'Verify',
    step_reset: 'New password',
    step_done: 'Done',
    verify_method: 'Verify by',
    by_email: 'Email',
    by_sms: 'SMS',
    new_password: 'New password',
    reset_password: 'Reset password',
    reset_done: 'Password reset',
    reset_done_desc: 'Please sign in with your new password.',
    back_to_login: 'Back to sign in',
    sent_to: 'Code sent to',
    back: 'Back',

    change_password_title: 'Change password',
    change_password_subtitle: 'Rotate your password regularly to keep your account safe.',
    current_password: 'Current password',
    pw_rules_title: 'Password rules',
    pw_rule_len: 'At least 8 characters',
    pw_rule_case: 'Mixed upper & lower case',
    pw_rule_num: 'Contains a number',
    pw_rule_sym: 'Contains a symbol (recommended)',
    save_change: 'Save',
    cancel: 'Cancel',
    pw_changed: 'Password updated',
    pw_changed_desc:
      'Your password has been updated. Other devices will be asked to sign in again.',
    back_to_app: 'Back to app',

    pw_enter: 'Enter a password',
    pw_weak: 'Weak',
    pw_fair: 'Fair',
    pw_good: 'Good',
    pw_strong: 'Strong',
    show: 'Show',
    hide: 'Hide',
    err_required: 'Required',
    err_email: 'Invalid email',
    err_phone: 'Invalid phone',
    err_pw_short: 'At least 8 characters',
    err_confirm: "Passwords don't match",
    err_agree: 'You must accept the terms',
    err_same: 'New password cannot match current',
  },
} as const;

type Lang = keyof typeof AUTH_STRINGS;
type AuthStrings = (typeof AUTH_STRINGS)[Lang];
type AuthView = 'login' | 'register' | 'forgot' | 'change_password';

// ============================================================
// 工具函数
// ============================================================
function calcStrength(pw: string): number {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^\w]/.test(pw)) s++;
  return s;
}

function maskAccount(acc: string, channel: 'email' | 'sms'): string {
  if (!acc) return '';
  if (channel === 'email') {
    const parts = acc.split('@');
    const a = parts[0] ?? '';
    const b = parts[1];
    if (!b) return acc;
    return a.slice(0, 2) + '***@' + b;
  }
  return acc.slice(0, 3) + '****' + acc.slice(-4);
}

// ============================================================
// Primitives
// ============================================================
function Field({
  label,
  error,
  extra,
  children,
}: {
  label: string;
  error?: string;
  extra?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="auth__field">
      <div className="auth__field-head">
        <label>{label}</label>
        {extra}
      </div>
      {children}
      {error && <div className="auth__error">{error}</div>}
    </div>
  );
}

function PasswordStrength({ strength, t }: { strength: number; t: AuthStrings }) {
  const levels = [t.pw_weak, t.pw_fair, t.pw_good, t.pw_strong];
  const colors = ['var(--danger)', 'var(--warning)', 'var(--info)', 'var(--success)'];
  return (
    <div className="auth__strength">
      <div className="auth__strength-bars">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            style={{ background: i < strength ? colors[strength - 1] : 'var(--border)' }}
          />
        ))}
      </div>
      <span style={{ color: strength > 0 ? colors[strength - 1] : 'var(--fg-subtle)' }}>
        {strength > 0 ? levels[strength - 1] : t.pw_enter}
      </span>
    </div>
  );
}

function SvgGoogle() {
  return (
    <svg width="14" height="14" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
      <path
        fill="#4285F4"
        d="M45.12 24.55c0-1.58-.14-3.1-.4-4.55H24v8.6h11.84a10.14 10.14 0 0 1-4.4 6.65v5.52h7.12c4.16-3.82 6.56-9.45 6.56-16.22z"
      />
      <path
        fill="#34A853"
        d="M24 46c5.94 0 10.92-1.97 14.56-5.32l-7.12-5.52c-1.97 1.32-4.5 2.1-7.44 2.1-5.73 0-10.58-3.86-12.3-9.05H4.32v5.7A22 22 0 0 0 24 46z"
      />
      <path
        fill="#FBBC05"
        d="M11.7 28.21A13.2 13.2 0 0 1 11 24c0-1.46.25-2.88.7-4.21v-5.7H4.32A22 22 0 0 0 2 24c0 3.55.85 6.92 2.32 9.9l7.38-5.69z"
      />
      <path
        fill="#EA4335"
        d="M24 10.75c3.23 0 6.13 1.11 8.4 3.28l6.32-6.32C34.9 4.17 29.93 2 24 2a22 22 0 0 0-19.68 12.09l7.38 5.7C13.42 14.6 18.27 10.75 24 10.75z"
      />
    </svg>
  );
}

// ============================================================
// LOGIN
// ============================================================
function LoginForm({
  t,
  onSwitch,
}: {
  t: AuthStrings;
  onSwitch: (v: AuthView) => void;
}) {
  const { loginAsync, isLoggingIn } = useAuth();
  const [mode, setMode] = useState<'password' | 'sms' | 'qr'>('password');
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [sms, setSms] = useState('');
  const [phone, setPhone] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // 倒计时
  const startCountdown = () => {
    setCountdown(60);
    const id = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(id);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  };

  const sendSms = () => {
    if (!/^1\d{10}$/.test(phone) && !/^\+/.test(phone)) {
      setErrors({ phone: t.err_phone });
      return;
    }
    setErrors({});
    startCountdown();
    toast.info('验证码已发送（演示模式）');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (mode === 'password') {
      if (!account) errs.account = t.err_required;
      if (!password) errs.password = t.err_required;
    } else if (mode === 'sms') {
      if (!phone) errs.phone = t.err_required;
      if (!sms) errs.sms = t.err_required;
    }
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }

    if (mode === 'sms') {
      // 短信登录演示占位
      toast.info('短信登录暂未开放，请使用密码登录');
      return;
    }

    // loginAsync 内部已处理 token 存储与 navigate，这里只需捕获错误
    loginAsync({ username: account, password })
      .then(() => {
        if (remember) {
          localStorage.setItem('mb_remember_me', '1');
        }
        // useAuth 内部已处理 token 存储与 navigate
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : '登录失败，请检查账号和密码';
        toast.error(msg);
        setErrors({ password: msg });
      });
  };

  return (
    <>
      <h2 className="auth__title">{t.welcome_back}</h2>
      <p className="auth__subtitle">{t.login_subtitle}</p>

      <div className="auth__tabs">
        {(
          [
            { id: 'password', icon: 'lock', label: t.password_login },
            { id: 'sms', icon: 'phone', label: t.sms_login },
            { id: 'qr', icon: 'grid', label: t.qr_login },
          ] as const
        ).map((tb) => (
          <button
            key={tb.id}
            type="button"
            className={'auth__tab' + (mode === tb.id ? ' auth__tab--active' : '')}
            onClick={() => {
              setMode(tb.id);
              setErrors({});
            }}
          >
            <Icon name={tb.icon} size={12} /> {tb.label}
          </button>
        ))}
      </div>

      {mode === 'qr' ? (
        <div className="auth__qr">
          <div className="auth__qr-code">
            <svg
              width="180"
              height="180"
              viewBox="0 0 180 180"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <pattern
                  id="qrdots"
                  width="10"
                  height="10"
                  patternUnits="userSpaceOnUse"
                >
                  <rect width="7" height="7" fill="#14110f" />
                </pattern>
              </defs>
              <rect width="180" height="180" fill="white" />
              <rect
                x="5"
                y="5"
                width="170"
                height="170"
                fill="url(#qrdots)"
                opacity="0.15"
              />
              {([0, 120] as const).map((x) =>
                ([0, 120] as const).map((y) => (
                  <g key={`${x}-${y}`} transform={`translate(${5 + x},${5 + y})`}>
                    <rect width="50" height="50" fill="#14110f" />
                    <rect x="8" y="8" width="34" height="34" fill="white" />
                    <rect x="16" y="16" width="18" height="18" fill="#14110f" />
                  </g>
                )),
              )}
              <g transform="translate(70, 70)">
                <rect width="40" height="40" fill="white" rx="8" />
                <text
                  x="20"
                  y="28"
                  textAnchor="middle"
                  fontSize="20"
                  fontWeight="700"
                  fill="#D97757"
                >
                  A
                </text>
              </g>
            </svg>
          </div>
          <div className="auth__qr-hint">
            <Icon name="phone" size={13} /> {t.qr_hint}
          </div>
          <button
            className="auth__qr-refresh"
            type="button"
            onClick={() => toast.info('二维码已刷新（演示模式）')}
          >
            <Icon name="activity" size={12} /> {t.qr_refresh}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="auth__form" noValidate>
          {mode === 'password' ? (
            <>
              <Field label={t.account} error={errors.account}>
                <div className="auth__input-wrap">
                  <Icon name="mail" size={14} />
                  <input
                    value={account}
                    onChange={(e) => setAccount(e.target.value)}
                    autoComplete="username"
                    placeholder={t.account_ph}
                  />
                </div>
              </Field>

              <Field
                label={t.password}
                error={errors.password}
                extra={
                  <button
                    type="button"
                    className="auth__link"
                    onClick={() => onSwitch('forgot')}
                  >
                    {t.forgot_password}
                  </button>
                }
              >
                <div className="auth__input-wrap">
                  <Icon name="lock" size={14} />
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    placeholder={t.password_ph}
                  />
                  <button
                    type="button"
                    className="auth__input-btn"
                    onClick={() => setShowPw(!showPw)}
                    title={showPw ? t.hide : t.show}
                  >
                    <Icon name="eye" size={14} />
                  </button>
                </div>
              </Field>
            </>
          ) : (
            <>
              <Field label={t.phone} error={errors.phone}>
                <div className="auth__input-wrap">
                  <Icon name="phone" size={14} />
                  <span className="auth__country">+86</span>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t.phone_ph}
                    inputMode="tel"
                  />
                </div>
              </Field>

              <Field label={t.verify_code} error={errors.sms}>
                <div className="auth__input-wrap">
                  <Icon name="key" size={14} />
                  <input
                    value={sms}
                    onChange={(e) => setSms(e.target.value)}
                    placeholder={t.verify_ph}
                    inputMode="numeric"
                    maxLength={6}
                  />
                  <button
                    type="button"
                    className="auth__sms-btn"
                    onClick={sendSms}
                    disabled={countdown > 0}
                  >
                    {countdown > 0 ? `${countdown}s` : t.send_code}
                  </button>
                </div>
              </Field>
            </>
          )}

          <div className="auth__row-between">
            <label className="auth__check">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              <span>{t.remember_me}</span>
            </label>
            {mode === 'sms' && (
              <button
                type="button"
                className="auth__link"
                onClick={() => onSwitch('forgot')}
              >
                {t.forgot_password}
              </button>
            )}
          </div>

          <button type="submit" className="auth__submit" disabled={isLoggingIn}>
            {isLoggingIn ? (
              <span className="auth__spinner" />
            ) : (
              <>
                {t.sign_in} <Icon name="chevron_right" size={13} />
              </>
            )}
          </button>
        </form>
      )}

      <div className="auth__divider">
        <span>{t.or_continue}</span>
      </div>
      <div className="auth__sso">
        <button
          type="button"
          className="auth__sso-btn"
          title="SSO"
          onClick={() => toast.info('SSO 登录暂未开放')}
        >
          <Icon name="key" size={14} /> SSO
        </button>
        <button
          type="button"
          className="auth__sso-btn"
          title="Google"
          onClick={() => toast.info('Google 登录暂未开放')}
        >
          <SvgGoogle /> Google
        </button>
        <button
          type="button"
          className="auth__sso-btn"
          title="企业微信"
          onClick={() => toast.info('WeCom 登录暂未开放')}
        >
          <Icon name="msg" size={14} /> WeCom
        </button>
      </div>

      <div className="auth__footer-row">
        {t.no_account}{' '}
        <button
          type="button"
          className="auth__link auth__link--strong"
          onClick={() => onSwitch('register')}
        >
          {t.sign_up}
        </button>
      </div>
    </>
  );
}

// ============================================================
// REGISTER
// ============================================================
function RegisterForm({
  t,
  onSwitch,
}: {
  t: AuthStrings;
  onSwitch: (v: AuthView) => void;
}) {
  const [form, setForm] = useState({
    orgName: '',
    orgType: 'company' as 'company' | 'team' | 'personal',
    name: '',
    email: '',
    phone: '',
    password: '',
    confirm: '',
    agree: false,
  });
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm({ ...form, [k]: v });

  const strength = useMemo(() => calcStrength(form.password), [form.password]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.orgName) errs.orgName = t.err_required;
    if (!form.name) errs.name = t.err_required;
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = t.err_email;
    if (form.phone && !/^\+?\d[\d\s-]{6,}$/.test(form.phone)) errs.phone = t.err_phone;
    if (form.password.length < 8) errs.password = t.err_pw_short;
    if (form.password !== form.confirm) errs.confirm = t.err_confirm;
    if (!form.agree) errs.agree = t.err_agree;
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setLoading(true);
    // 注册功能暂未开放，展示 toast 占位
    setTimeout(() => {
      setLoading(false);
      toast.info('注册功能暂未开放，请联系管理员创建账号');
    }, 300);
  };

  return (
    <>
      <h2 className="auth__title">{t.create_account}</h2>
      <p className="auth__subtitle">{t.register_subtitle}</p>

      <form onSubmit={submit} className="auth__form" noValidate>
        <Field label={t.org_name} error={errors.orgName}>
          <div className="auth__input-wrap">
            <Icon name="building" size={14} />
            <input
              value={form.orgName}
              onChange={(e) => set('orgName', e.target.value)}
              placeholder={t.org_name_ph}
            />
          </div>
        </Field>

        <Field label={t.org_type}>
          <div className="auth__seg">
            {(
              [
                { id: 'company', label: t.org_type_company, icon: 'building' },
                { id: 'team', label: t.org_type_team, icon: 'users' },
                { id: 'personal', label: t.org_type_personal, icon: 'sparkle' },
              ] as const
            ).map((o) => (
              <button
                key={o.id}
                type="button"
                className={
                  'auth__seg-btn' + (form.orgType === o.id ? ' auth__seg-btn--active' : '')
                }
                onClick={() => set('orgType', o.id)}
              >
                <Icon name={o.icon} size={12} /> {o.label}
              </button>
            ))}
          </div>
        </Field>

        <div className="auth__grid-2">
          <Field label={t.full_name} error={errors.name}>
            <div className="auth__input-wrap">
              <Icon name="users" size={14} />
              <input
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                placeholder={t.full_name_ph}
              />
            </div>
          </Field>

          <Field label={t.email} error={errors.email}>
            <div className="auth__input-wrap">
              <Icon name="mail" size={14} />
              <input
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                placeholder="name@company.com"
                type="email"
              />
            </div>
          </Field>
        </div>

        <Field label={`${t.phone} · ${t.optional}`} error={errors.phone}>
          <div className="auth__input-wrap">
            <Icon name="phone" size={14} />
            <span className="auth__country">+86</span>
            <input
              value={form.phone}
              onChange={(e) => set('phone', e.target.value)}
              placeholder={t.phone_ph}
              inputMode="tel"
            />
          </div>
        </Field>

        <Field label={t.password} error={errors.password}>
          <div className="auth__input-wrap">
            <Icon name="lock" size={14} />
            <input
              type={showPw ? 'text' : 'password'}
              value={form.password}
              onChange={(e) => set('password', e.target.value)}
              placeholder={t.password_ph}
              autoComplete="new-password"
            />
            <button
              type="button"
              className="auth__input-btn"
              onClick={() => setShowPw(!showPw)}
            >
              <Icon name="eye" size={14} />
            </button>
          </div>
          <PasswordStrength strength={strength} t={t} />
        </Field>

        <Field label={t.confirm_password} error={errors.confirm}>
          <div className="auth__input-wrap">
            <Icon name="lock" size={14} />
            <input
              type={showPw ? 'text' : 'password'}
              value={form.confirm}
              onChange={(e) => set('confirm', e.target.value)}
              placeholder={t.confirm_ph}
              autoComplete="new-password"
            />
          </div>
        </Field>

        <label className={'auth__check' + (errors.agree ? ' auth__check--error' : '')}>
          <input
            type="checkbox"
            checked={form.agree}
            onChange={(e) => set('agree', e.target.checked)}
          />
          <span>
            {t.agree_prefix} <a>{t.terms}</a> {t.and} <a>{t.privacy}</a>
          </span>
        </label>
        {errors.agree && <div className="auth__error">{errors.agree}</div>}

        <button type="submit" className="auth__submit" disabled={loading}>
          {loading ? (
            <span className="auth__spinner" />
          ) : (
            <>
              {t.create_account_btn} <Icon name="chevron_right" size={13} />
            </>
          )}
        </button>
      </form>

      <div className="auth__footer-row">
        {t.have_account}{' '}
        <button
          type="button"
          className="auth__link auth__link--strong"
          onClick={() => onSwitch('login')}
        >
          {t.sign_in}
        </button>
      </div>
    </>
  );
}

// ============================================================
// FORGOT
// ============================================================
function ForgotForm({
  t,
  onSwitch,
}: {
  t: AuthStrings;
  onSwitch: (v: AuthView) => void;
}) {
  const [step, setStep] = useState(1);
  const [channel, setChannel] = useState<'email' | 'sms'>('email');
  const [account, setAccount] = useState('');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [error, setError] = useState('');

  const strength = useMemo(() => calcStrength(pw), [pw]);

  const startCountdown = () => {
    setCountdown(60);
    const id = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(id);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  };

  const sendCode = () => {
    if (!account) {
      setError(t.err_required);
      return;
    }
    setError('');
    startCountdown();
    toast.info('验证码已发送（演示模式，后端暂未开放重置密码接口）');
    setStep(2);
  };

  return (
    <>
      <button className="auth__back" type="button" onClick={() => onSwitch('login')}>
        <Icon name="chevron_left" size={13} /> {t.back}
      </button>
      <h2 className="auth__title">{t.forgot_title}</h2>
      <p className="auth__subtitle">{t.forgot_subtitle}</p>

      <div className="auth__stepper">
        {[t.step_verify, t.step_reset, t.step_done].map((label, i) => (
          <div
            key={i}
            className={
              'auth__step' +
              (step > i ? ' auth__step--done' : step === i + 1 ? ' auth__step--active' : '')
            }
          >
            <div className="auth__step-num">
              {step > i ? <Icon name="check" size={12} /> : i + 1}
            </div>
            <span>{label}</span>
            {i < 2 && <div className="auth__step-line" />}
          </div>
        ))}
      </div>

      {step === 1 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendCode();
          }}
          className="auth__form"
          noValidate
        >
          <Field label={t.verify_method}>
            <div className="auth__seg">
              <button
                type="button"
                className={
                  'auth__seg-btn' + (channel === 'email' ? ' auth__seg-btn--active' : '')
                }
                onClick={() => setChannel('email')}
              >
                <Icon name="mail" size={12} /> {t.by_email}
              </button>
              <button
                type="button"
                className={
                  'auth__seg-btn' + (channel === 'sms' ? ' auth__seg-btn--active' : '')
                }
                onClick={() => setChannel('sms')}
              >
                <Icon name="phone" size={12} /> {t.by_sms}
              </button>
            </div>
          </Field>

          <Field label={channel === 'email' ? t.email : t.phone} error={error}>
            <div className="auth__input-wrap">
              <Icon name={channel === 'email' ? 'mail' : 'phone'} size={14} />
              <input
                value={account}
                onChange={(e) => setAccount(e.target.value)}
                placeholder={channel === 'email' ? 'name@company.com' : t.phone_ph}
              />
            </div>
          </Field>

          <button type="submit" className="auth__submit">
            {t.send_code} <Icon name="chevron_right" size={13} />
          </button>
        </form>
      )}

      {step === 2 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (pw.length < 8 || pw !== pw2) {
              setError(t.err_pw_short);
              return;
            }
            toast.info('密码重置功能暂未开放，请联系管理员');
            setStep(3);
          }}
          className="auth__form"
          noValidate
        >
          <Field
            label={t.verify_code}
            extra={
              <button
                type="button"
                className="auth__link"
                onClick={() => {
                  startCountdown();
                  toast.info('验证码已重发（演示模式）');
                }}
                disabled={countdown > 0}
              >
                {countdown > 0 ? `${countdown}s` : t.resend}
              </button>
            }
          >
            <div className="auth__input-wrap">
              <Icon name="key" size={14} />
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder={t.verify_ph}
                maxLength={6}
              />
            </div>
            <div className="auth__hint">
              <Icon name={channel === 'email' ? 'mail' : 'phone'} size={11} /> {t.sent_to}{' '}
              {maskAccount(account, channel)}
            </div>
          </Field>

          <Field label={t.new_password}>
            <div className="auth__input-wrap">
              <Icon name="lock" size={14} />
              <input
                type="password"
                value={pw}
                onChange={(e) => setPw(e.target.value)}
              />
            </div>
            <PasswordStrength strength={strength} t={t} />
          </Field>

          <Field
            label={t.confirm_password}
            error={pw && pw2 && pw !== pw2 ? t.err_confirm : ''}
          >
            <div className="auth__input-wrap">
              <Icon name="lock" size={14} />
              <input
                type="password"
                value={pw2}
                onChange={(e) => setPw2(e.target.value)}
              />
            </div>
          </Field>

          <button type="submit" className="auth__submit">
            {t.reset_password} <Icon name="chevron_right" size={13} />
          </button>
        </form>
      )}

      {step === 3 && (
        <div className="auth__done">
          <div className="auth__done-icon">
            <Icon name="check" size={30} />
          </div>
          <h3>{t.reset_done}</h3>
          <p>{t.reset_done_desc}</p>
          <button
            type="button"
            className="auth__submit"
            onClick={() => onSwitch('login')}
          >
            {t.back_to_login} <Icon name="chevron_right" size={13} />
          </button>
        </div>
      )}
    </>
  );
}

// ============================================================
// CHANGE PASSWORD (in-app)
// ============================================================
function ChangePasswordForm({
  t,
  onEnterApp,
}: {
  t: AuthStrings;
  onEnterApp: () => void;
}) {
  const changePasswordMutation = usePutUserMePassword();
  const [cur, setCur] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [show, setShow] = useState(false);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const strength = useMemo(() => calcStrength(pw), [pw]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!cur) errs.cur = t.err_required;
    if (pw.length < 8) errs.pw = t.err_pw_short;
    if (pw !== pw2) errs.pw2 = t.err_confirm;
    if (pw && cur && pw === cur) errs.pw = t.err_same;
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setErrors({});
    changePasswordMutation.mutate(
      { data: { oldPassword: cur, newPassword: pw } },
      {
        onSuccess: () => {
          setDone(true);
          toast.success(t.pw_changed);
        },
        onError: (err: unknown) => {
          const msg = err instanceof Error ? err.message : '修改失败，请检查当前密码';
          toast.error(msg);
          setErrors({ cur: msg });
        },
      },
    );
  };

  if (done) {
    return (
      <div className="auth__done">
        <div className="auth__done-icon">
          <Icon name="check" size={30} />
        </div>
        <h3>{t.pw_changed}</h3>
        <p>{t.pw_changed_desc}</p>
        <button type="button" className="auth__submit" onClick={onEnterApp}>
          {t.back_to_app} <Icon name="chevron_right" size={13} />
        </button>
      </div>
    );
  }

  return (
    <>
      <h2 className="auth__title">{t.change_password_title}</h2>
      <p className="auth__subtitle">{t.change_password_subtitle}</p>

      <form onSubmit={submit} className="auth__form" noValidate>
        <Field label={t.current_password} error={errors.cur}>
          <div className="auth__input-wrap">
            <Icon name="lock" size={14} />
            <input
              type={show ? 'text' : 'password'}
              value={cur}
              onChange={(e) => setCur(e.target.value)}
            />
            <button
              type="button"
              className="auth__input-btn"
              onClick={() => setShow(!show)}
            >
              <Icon name="eye" size={14} />
            </button>
          </div>
        </Field>

        <Field label={t.new_password} error={errors.pw}>
          <div className="auth__input-wrap">
            <Icon name="lock" size={14} />
            <input
              type={show ? 'text' : 'password'}
              value={pw}
              onChange={(e) => setPw(e.target.value)}
            />
          </div>
          <PasswordStrength strength={strength} t={t} />
        </Field>

        <Field label={t.confirm_password} error={errors.pw2}>
          <div className="auth__input-wrap">
            <Icon name="lock" size={14} />
            <input
              type={show ? 'text' : 'password'}
              value={pw2}
              onChange={(e) => setPw2(e.target.value)}
            />
          </div>
        </Field>

        <div className="auth__rules">
          <div className="auth__rules-title">{t.pw_rules_title}</div>
          <ul>
            <li className={pw.length >= 8 ? 'ok' : ''}>
              <Icon name="check" size={11} /> {t.pw_rule_len}
            </li>
            <li className={/[A-Z]/.test(pw) && /[a-z]/.test(pw) ? 'ok' : ''}>
              <Icon name="check" size={11} /> {t.pw_rule_case}
            </li>
            <li className={/\d/.test(pw) ? 'ok' : ''}>
              <Icon name="check" size={11} /> {t.pw_rule_num}
            </li>
            <li className={/[^\w]/.test(pw) ? 'ok' : ''}>
              <Icon name="check" size={11} /> {t.pw_rule_sym}
            </li>
          </ul>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="auth__submit auth__submit--ghost"
            onClick={onEnterApp}
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            className="auth__submit"
            disabled={changePasswordMutation.isPending}
          >
            {changePasswordMutation.isPending ? (
              <span className="auth__spinner" />
            ) : (
              <>
                {t.save_change} <Icon name="chevron_right" size={13} />
              </>
            )}
          </button>
        </div>
      </form>
    </>
  );
}

// ============================================================
// AuthModule（顶层，等价 AuthPage）
// ============================================================
export interface AuthModuleProps {
  /** 初始视图，默认 "login" */
  initialView?: AuthView;
}

export function AuthModule({ initialView = 'login' }: AuthModuleProps) {
  const [view, setView] = useState<AuthView>(initialView);
  const { language, setLanguage } = useLanguage();
  const { colorMode, setColorMode } = useStyle();
  const navigate = useNavigate();

  const lang: Lang = language === 'zh-CN' ? 'zh' : 'en';
  const t = AUTH_STRINGS[lang];

  const handleEnterApp = () => {
    navigate({ to: '/dashboard' });
  };

  const toggleTheme = () => {
    setColorMode(colorMode === 'dark' ? 'light' : 'dark');
  };

  return (
    <div className="auth">
      {/* 左侧宣传面板 */}
      <aside className="auth__side">
        <div className="auth__brand">
          <div className="auth__brand-mark">A</div>
          <div>
            <div className="auth__brand-name">
              {lang === 'zh' ? '昕越管理后台' : 'Acme Admin'}
            </div>
            <div className="auth__brand-tagline">
              {lang === 'zh' ? '企业数字化底座' : 'Enterprise platform'}
            </div>
          </div>
        </div>

        <div className="auth__pitch">
          <h1 className="auth__pitch-title">
            {lang === 'zh' ? '一个可伸缩的' : 'A scalable'}
            <br />
            <span className="auth__pitch-accent">
              {lang === 'zh' ? '企业管理底座' : 'admin foundation.'}
            </span>
          </h1>
          <p className="auth__pitch-desc">
            {lang === 'zh'
              ? '多主题、多布局、多语言。同一套后台，同时服务于协同 SaaS、HR 与物流 ERP。'
              : 'Multi-theme, multi-layout, bilingual. One admin stack for SaaS, HR and logistics.'}
          </p>
          <ul className="auth__pitch-list">
            <li>
              <Icon name="check" size={12} />{' '}
              {lang === 'zh' ? '开箱即用的权限、菜单、成员模块' : 'Out-of-the-box RBAC, menus, members'}
            </li>
            <li>
              <Icon name="check" size={12} />{' '}
              {lang === 'zh' ? '完整的业务线示例（发票、公告）' : 'Full business-line examples'}
            </li>
            <li>
              <Icon name="check" size={12} />{' '}
              {lang === 'zh' ? '可持续演进的设计系统' : 'Evolving design system'}
            </li>
          </ul>
        </div>

        {/* 装饰背景 */}
        <div className="auth__grid-bg" aria-hidden>
          <div className="auth__grid-blob auth__grid-blob--a" />
          <div className="auth__grid-blob auth__grid-blob--b" />
        </div>

        <footer className="auth__side-footer">
          <span>© 2026 Acme</span>
          <span>· {lang === 'zh' ? 'v4.2.0 · 稳定版' : 'v4.2.0 · Stable'}</span>
        </footer>
      </aside>

      {/* 右侧表单 */}
      <main className="auth__main">
        <div className="auth__toolbar">
          <button
            className="auth__toolbar-link"
            onClick={() => setLanguage(lang === 'zh' ? 'en-US' : 'zh-CN')}
          >
            <Icon name="globe" size={13} /> {lang === 'zh' ? 'English' : '中文'}
          </button>
          <span className="auth__toolbar-sep" />
          <button className="auth__toolbar-link" onClick={toggleTheme}>
            <Icon name="moon" size={13} /> {lang === 'zh' ? '切换主题' : 'Theme'}
          </button>
        </div>

        <div className="auth__card">
          {view === 'login' && (
            <LoginForm t={t} onSwitch={setView} />
          )}
          {view === 'register' && (
            <RegisterForm t={t} onSwitch={setView} />
          )}
          {view === 'forgot' && <ForgotForm t={t} onSwitch={setView} />}
          {view === 'change_password' && (
            <ChangePasswordForm t={t} onEnterApp={handleEnterApp} />
          )}
        </div>

        <footer className="auth__footer">
          <a>{t.terms}</a>
          <span>·</span>
          <a>{t.privacy}</a>
          <span>·</span>
          <a>{t.help}</a>
        </footer>
      </main>
    </div>
  );
}
