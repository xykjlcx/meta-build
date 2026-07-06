// /auth/login — 渲染 Claude Design AuthModule（login view）
// 旧的 shadcn 风格 login 已替换为 claude-auth/auth-module

import { createFileRoute } from '@tanstack/react-router';
import { AuthModule } from '../../pages/claude-auth/auth-module';

interface LoginSearch {
  redirect?: string;
}

export const Route = createFileRoute('/auth/login')({
  validateSearch: (search: Record<string, unknown>): LoginSearch => ({
    redirect: typeof search.redirect === 'string' ? search.redirect : undefined,
  }),
  component: LoginPage,
});

function LoginPage() {
  return <AuthModule initialView="login" />;
}
