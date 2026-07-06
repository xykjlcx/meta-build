// 1:1 翻译自 claude-design-test01/components/profile.jsx: ProfileInfo
// 基本信息 + 工作信息 + 个人简介三张卡片

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { ClaudeIcon } from '../../components/claude-icon';
import type { ProfileUser } from './types';

interface ProfileInfoProps {
  me: ProfileUser;
}

export function ProfileInfo({ me }: ProfileInfoProps) {
  const [edit, setEdit] = useState<string | null>(null);

  return (
    <div className="profile__cards">
      {/* 基本信息 */}
      <div className="profile__card">
        <div className="profile__card-head">
          <h3>
            <ClaudeIcon name="users" size={14} /> 基本信息
          </h3>
          <button type="button" className="btn btn--ghost btn--sm">
            <ClaudeIcon name="edit" size={12} /> 编辑
          </button>
        </div>
        <dl className="profile__kv">
          <KvRow k="name" label="姓名" value={me.displayName} onEdit={setEdit} />
          <KvRow k="email" label="邮箱" value={me.email ?? '—'} onEdit={setEdit} />
          <KvRow k="phone" label="手机号" value={me.phone ?? '—'} onEdit={setEdit} />
          <KvRow k="dept" label="部门" value={me.deptName} editable={false} onEdit={setEdit} />
          <KvRow k="role" label="角色" value={me.roleLabel} editable={false} onEdit={setEdit} />
          <KvRow k="loc" label="所在地" value="—" onEdit={setEdit} />
        </dl>
      </div>

      {/* 工作信息 */}
      <div className="profile__card">
        <div className="profile__card-head">
          <h3>
            <ClaudeIcon name="building" size={14} /> 工作信息
          </h3>
        </div>
        <dl className="profile__kv">
          <KvRow
            k="job"
            label="工号"
            value={`E-${String(me.userId).padStart(5, '0')}`}
            editable={false}
            onEdit={setEdit}
          />
          <KvRow k="title" label="职位" value="—" onEdit={setEdit} />
          <KvRow k="join" label="入职日期" value="—" editable={false} onEdit={setEdit} />
          <KvRow k="mgr" label="直属上级" value="—" editable={false} onEdit={setEdit} />
          <KvRow k="lang" label="语言" value="中文 / English" onEdit={setEdit} />
          <KvRow k="tz" label="时区" value="Asia/Shanghai (GMT+8)" onEdit={setEdit} />
        </dl>
      </div>

      {/* 个人简介 */}
      <div className="profile__card" style={{ gridColumn: '1 / -1' }}>
        <div className="profile__card-head">
          <h3>
            <ClaudeIcon name="sparkle" size={14} /> 个人简介
          </h3>
          <button type="button" className="btn btn--ghost btn--sm">
            <ClaudeIcon name="edit" size={12} /> 编辑
          </button>
        </div>
        <p style={{ margin: 0, fontSize: 13, color: 'var(--fg-muted)', lineHeight: 1.7 }}>
          暂无简介。
        </p>
      </div>

      {/* 内联编辑弹框 */}
      {edit !== null &&
        createPortal(
          // biome-ignore lint/a11y/useKeyWithClickEvents: prototype overlay pattern，点击蒙层关闭
          <div className="fdrawer__mask" onClick={() => setEdit(null)}>
            {/* biome-ignore lint/a11y/useKeyWithClickEvents: stopPropagation on inner div */}
            <div
              style={{
                position: 'fixed',
                top: '30%',
                left: '50%',
                transform: 'translate(-50%,-50%)',
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                padding: 20,
                borderRadius: 12,
                width: 380,
                boxShadow: 'var(--shadow-lg)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>编辑 · {edit}</div>
              <input
                className="input"
                style={{ width: '100%' }}
                defaultValue=""
                placeholder="输入新值"
              />
              <div
                style={{
                  display: 'flex',
                  gap: 8,
                  justifyContent: 'flex-end',
                  marginTop: 14,
                }}
              >
                <button type="button" className="btn btn--ghost" onClick={() => setEdit(null)}>
                  取消
                </button>
                <button type="button" className="btn btn--primary" onClick={() => setEdit(null)}>
                  保存
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

// ---- 内部 KvRow 组件 ----
interface KvRowProps {
  k: string;
  label: string;
  value: string;
  editable?: boolean;
  onEdit: (k: string) => void;
}

function KvRow({ k, label, value, editable = true, onEdit }: KvRowProps) {
  return (
    <>
      <dt>{label}</dt>
      <dd className={editable ? 'editable' : ''}>
        {value}
        {editable && (
          <button
            type="button"
            className="profile__edit-hit"
            onClick={() => onEdit(k)}
            title="edit"
          >
            <ClaudeIcon name="edit" size={11} />
          </button>
        )}
      </dd>
    </>
  );
}
