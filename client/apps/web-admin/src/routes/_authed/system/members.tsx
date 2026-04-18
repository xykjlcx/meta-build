import { requireAuth } from '@mb/app-shell';
import { createFileRoute } from '@tanstack/react-router';

import { ClaudeMembersPage } from '../../../pages/claude-members/members-page';

export const Route = createFileRoute('/_authed/system/members')({
  beforeLoad: requireAuth({ permission: 'iam:user:list' }),
  component: ClaudeMembersPage,
});
