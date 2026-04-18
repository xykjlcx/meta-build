// /auth/forgot-password — 渲染 Claude Design AuthModule（forgot view）
// 旧的占位页面已替换为完整的找回密码流程

import { createFileRoute } from '@tanstack/react-router';
import { AuthModule } from '../../pages/claude-auth/auth-module';

export const Route = createFileRoute('/auth/forgot-password')({
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  return <AuthModule initialView="forgot" />;
}
