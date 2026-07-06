import { requireAuth } from '@mb/app-shell';
import { createFileRoute } from '@tanstack/react-router';
import { ClaudeWechatBindPage } from '../../../pages/claude-wechat/wechat-bind-page';

export const Route = createFileRoute('/_authed/settings/wechat-bind')({
  beforeLoad: requireAuth(),
  component: ClaudeWechatBindPage,
});
