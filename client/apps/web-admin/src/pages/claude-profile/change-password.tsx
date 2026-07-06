// 1:1 翻译自 claude-design-test01/components/profile.jsx: ChangePasswordPage（内联表单部分）
// 对接后端 PUT /api/v1/users/me/password

import { usePutUserMePassword } from '@mb/api-sdk';
import type React from 'react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ClaudeIcon } from '../../components/claude-icon';

export function ChangePasswordForm() {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const { mutate, isPending } = usePutUserMePassword({
    mutation: {
      onSuccess: () => {
        toast.success('密码已修改');
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
      },
      onError: () => {
        toast.error('密码修改失败，请检查旧密码是否正确');
      },
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('两次输入的新密码不一致');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('新密码长度不能少于 6 位');
      return;
    }
    mutate({ data: { oldPassword, newPassword } });
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 20px' }}>
        <ClaudeIcon name="lock" size={14} style={{ marginRight: 6 }} />
        修改密码
      </h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <label className="form-label" htmlFor="old-password">
            当前密码
          </label>
          <input
            id="old-password"
            className="input"
            type="password"
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
            placeholder="请输入当前密码"
            style={{ width: '100%' }}
            required
          />
        </div>

        <div>
          <label className="form-label" htmlFor="new-password">
            新密码
          </label>
          <input
            id="new-password"
            className="input"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="至少 6 位"
            style={{ width: '100%' }}
            required
          />
        </div>

        <div>
          <label className="form-label" htmlFor="confirm-password">
            确认新密码
          </label>
          <input
            id="confirm-password"
            className="input"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="再次输入新密码"
            style={{ width: '100%' }}
            required
          />
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 20 }}>
        <button
          type="submit"
          className="btn btn--primary"
          disabled={isPending || !oldPassword || !newPassword || !confirmPassword}
        >
          {isPending ? '提交中…' : '确认修改'}
        </button>
      </div>
    </form>
  );
}
