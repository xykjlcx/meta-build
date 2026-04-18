import { createFileRoute } from '@tanstack/react-router';

import { ClaudeDashboardPage } from '../../pages/claude-dashboard';

export const Route = createFileRoute('/_authed/dashboard')({
  component: ClaudeDashboardPage,
});
