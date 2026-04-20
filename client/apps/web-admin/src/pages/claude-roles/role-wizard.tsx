// RoleEdit (含 stepper + 三步 basic/perms/review) —— 从 prototype roles.jsx 582~764 行 1:1 移植
// 文件命名 role-wizard 以对齐任务要求,对应原 prototype 函数 RoleEdit

import { Fragment, useState } from 'react';
import { ClaudeIcon as Icon } from '../../components/claude-icon';
import type { STRINGS } from '../../data/claude-demo-data';
import { countGranted, countTotalActions } from './helpers';
import { PermissionMatrix } from './role-perm-matrix';
import type { Lang, PermModule, Role, RoleGrants, RoleTone, WizardStep } from './types';

// 保存时传给上游的角色元数据(不含 id)
type RoleFormData = Omit<Role, 'id'>;

interface RoleWizardProps {
  role: Role | null; // null 表示 create
  catalog: PermModule[];
  grants: RoleGrants;
  allRoles: Role[];
  allGrants: Record<number, RoleGrants>;
  lang: Lang;
  t: typeof STRINGS.zh;
  onCancel: () => void;
  onSave: (data: RoleFormData, grants: RoleGrants) => void;
}

export function RoleWizard({
  role,
  catalog,
  grants,
  allRoles,
  allGrants,
  lang,
  t,
  onCancel,
  onSave,
}: RoleWizardProps) {
  const isCreate = !role;
  const [form, setForm] = useState<RoleFormData>(
    role
      ? { ...role }
      : {
          name_zh: '',
          name_en: '',
          builtin: false,
          tone: 'brand',
          perms: 0,
          assigned: 0,
        },
  );
  const [localGrants, setLocalGrants] = useState<RoleGrants>({ ...(grants || {}) });
  const [step, setStep] = useState<WizardStep>('basic');

  const update = <K extends keyof RoleFormData>(k: K, v: RoleFormData[K]) =>
    setForm({ ...form, [k]: v });

  const copyFrom = (srcId: number) => {
    if (!srcId) return;
    if (
      !confirm(
        lang === 'zh' ? '将覆盖当前权限设置,是否继续?' : 'This replaces current permissions. Continue?',
      )
    )
      return;
    setLocalGrants({ ...(allGrants[srcId] || {}) });
  };

  const valid = !!form.name_zh && !!form.name_en;

  return (
    <div className="page page-enter">
      <div className="page__crumbs">
        <button type="button" onClick={onCancel} className="crumb-link">
          {t.roles}
        </button>
        <Icon name="chevron_right" size={12} />
        <span>{isCreate ? t.create_role : t.edit_role}</span>
      </div>

      <div className="page__header">
        <div>
          <h1 className="page__title">{isCreate ? t.create_role : t.edit_role}</h1>
          <p className="page__desc">
            {isCreate
              ? lang === 'zh'
                ? '定义一个自定义角色并分配权限'
                : 'Define a custom role and assign permissions'
              : lang === 'zh'
                ? '修改角色元数据与权限配置'
                : 'Update role metadata and permission configuration'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn--secondary" onClick={onCancel}>
            {lang === 'zh' ? '取消' : 'Cancel'}
          </button>
          <button
            type="button"
            className="btn btn--primary"
            disabled={!valid}
            onClick={() => onSave({ ...form, perms: countGranted(localGrants, catalog) }, localGrants)}
          >
            <Icon name="check" size={13} /> {t.save_role}
          </button>
        </div>
      </div>

      {/* Stepper */}
      <div className="stepper">
        {(
          [
            { id: 'basic', zh: '基本信息', en: 'Basic', num: 1 },
            { id: 'perms', zh: '权限配置', en: 'Permissions', num: 2 },
            { id: 'review', zh: '成员与预览', en: 'Review', num: 3 },
          ] as const
        ).map((s, i, arr) => (
          <Fragment key={s.id}>
            <button
              type="button"
              className={'stepper__step' + (step === s.id ? ' stepper__step--active' : '')}
              onClick={() => setStep(s.id)}
            >
              <span className="stepper__num">{s.num}</span>
              <span>{lang === 'zh' ? s.zh : s.en}</span>
            </button>
            {i < arr.length - 1 && <div className="stepper__line" />}
          </Fragment>
        ))}
      </div>

      {/* Step bodies */}
      {step === 'basic' && (
        <div className="card" style={{ padding: 24, maxWidth: 820 }}>
          <div className="form-grid">
            <div>
              <label className="form-label">
                {lang === 'zh' ? '角色名(中)' : 'Role name (ZH)'}{' '}
                <span style={{ color: 'var(--danger)' }}>*</span>
              </label>
              <input
                className="input"
                style={{ width: '100%' }}
                value={form.name_zh}
                onChange={(e) => update('name_zh', e.target.value)}
                placeholder={lang === 'zh' ? '例如:财务审批人' : 'e.g. Finance Approver'}
              />
            </div>
            <div>
              <label className="form-label">
                {lang === 'zh' ? '角色名(英)' : 'Role name (EN)'}{' '}
                <span style={{ color: 'var(--danger)' }}>*</span>
              </label>
              <input
                className="input"
                style={{ width: '100%' }}
                value={form.name_en}
                onChange={(e) => update('name_en', e.target.value)}
                placeholder="e.g. Finance Approver"
              />
            </div>
            <div style={{ gridColumn: 'span 2' }}>
              <label className="form-label">{t.role_code}</label>
              <input
                className="input"
                style={{ width: '100%', fontFamily: 'var(--font-mono)' }}
                value={`role_${(form.name_en || '').toLowerCase().replace(/\s+/g, '_') || 'my_role'}`}
                readOnly
              />
              <div className="form-hint">
                {lang === 'zh'
                  ? '根据英文名自动生成,不可重复'
                  : 'Auto-generated from English name, must be unique'}
              </div>
            </div>
            <div style={{ gridColumn: 'span 2' }}>
              <label className="form-label">{t.role_desc}</label>
              <textarea
                className="input"
                style={{ width: '100%', minHeight: 72, resize: 'vertical', padding: 10 }}
                placeholder={
                  lang === 'zh' ? '描述这个角色的适用场景…' : 'Describe when this role applies…'
                }
              />
            </div>
            <div>
              <label className="form-label">{t.role_color}</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {(['brand', 'success', 'warning', 'danger', 'info'] as RoleTone[]).map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    onClick={() => update('tone', tone)}
                    className={'tone-swatch' + (form.tone === tone ? ' tone-swatch--active' : '')}
                    style={{ background: `var(--${tone}-bg)`, color: `var(--${tone})` }}
                  >
                    <span className="swatch" style={{ background: `var(--${tone})` }} />
                    {tone}
                    {form.tone === tone && <Icon name="check" size={11} />}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="form-label">{t.copy_from}</label>
              <select
                className="input"
                style={{ width: '100%' }}
                defaultValue=""
                onChange={(e) => copyFrom(parseInt(e.target.value, 10) || 0)}
              >
                <option value="">{lang === 'zh' ? '— 不复制 —' : "— Don't copy —"}</option>
                {allRoles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {lang === 'zh' ? r.name_zh : r.name_en}
                  </option>
                ))}
              </select>
              <div className="form-hint">
                {lang === 'zh'
                  ? '选择一个角色以复制其权限为初始配置'
                  : 'Start with permissions from an existing role'}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 24 }}>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => setStep('perms')}
              disabled={!valid}
            >
              {lang === 'zh' ? '下一步:配置权限' : 'Next: permissions'}{' '}
              <Icon name="chevron_right" size={12} />
            </button>
          </div>
        </div>
      )}

      {step === 'perms' && (
        <>
          <PermissionMatrix
            catalog={catalog}
            grants={localGrants}
            setGrants={setLocalGrants}
            lang={lang}
            t={t}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16 }}>
            <button type="button" className="btn btn--secondary" onClick={() => setStep('basic')}>
              <Icon name="chevron_left" size={12} /> {lang === 'zh' ? '上一步' : 'Back'}
            </button>
            <button type="button" className="btn btn--primary" onClick={() => setStep('review')}>
              {lang === 'zh' ? '下一步:预览' : 'Next: review'}{' '}
              <Icon name="chevron_right" size={12} />
            </button>
          </div>
        </>
      )}

      {step === 'review' && (
        <div className="card" style={{ padding: 24 }}>
          <div className="card-heading">
            <h3>{lang === 'zh' ? '即将保存' : 'Ready to save'}</h3>
          </div>
          <div className="review-grid">
            <div>
              <div className="review-label">{lang === 'zh' ? '角色名' : 'Role'}</div>
              <div className="review-value">
                <div
                  className="role-card__icon"
                  style={{
                    width: 28,
                    height: 28,
                    background: `var(--${form.tone}-bg)`,
                    color: `var(--${form.tone})`,
                    marginRight: 10,
                    display: 'inline-grid',
                    verticalAlign: -8,
                  }}
                >
                  <Icon name="key" size={14} />
                </div>
                {lang === 'zh' ? form.name_zh : form.name_en}
              </div>
            </div>
            <div>
              <div className="review-label">{t.role_code}</div>
              <div className="review-value mono">
                {`role_${(form.name_en || '').toLowerCase().replace(/\s+/g, '_')}`}
              </div>
            </div>
            <div>
              <div className="review-label">{t.perm_granted}</div>
              <div className="review-value">
                <strong style={{ color: 'var(--brand)' }}>{countGranted(localGrants, catalog)}</strong> /{' '}
                {countTotalActions(catalog)}
              </div>
            </div>
            <div>
              <div className="review-label">{t.role_members}</div>
              <div className="review-value">
                {isCreate ? 0 : role.assigned} {lang === 'zh' ? '人' : 'members'}
              </div>
            </div>
          </div>
          <div
            style={{
              marginTop: 20,
              padding: 14,
              background: 'var(--warning-bg)',
              borderRadius: 8,
              display: 'flex',
              gap: 10,
              color: 'var(--warning)',
            }}
          >
            <Icon name="help" size={14} />
            <div style={{ fontSize: 12 }}>
              {lang === 'zh'
                ? '保存后,被分配此角色的成员将立即获得新权限。历史操作记录将保留。'
                : 'Once saved, assigned members will receive the new permissions immediately. Historical activity will be preserved.'}
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 20 }}>
            <button type="button" className="btn btn--secondary" onClick={() => setStep('perms')}>
              <Icon name="chevron_left" size={12} /> {lang === 'zh' ? '上一步' : 'Back'}
            </button>
            <button
              type="button"
              className="btn btn--primary"
              disabled={!valid}
              onClick={() => onSave({ ...form, perms: countGranted(localGrants, catalog) }, localGrants)}
            >
              <Icon name="check" size={13} /> {t.save_role}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
