import { createFileRoute } from '@tanstack/react-router';

import { ClaudeMenusPage } from '../../../pages/claude-menus/menus-page';

export const Route = createFileRoute('/_authed/system/menus')({
  component: ClaudeMenusPage,
});
