import { requireAuth } from '@mb/app-shell';
import { createFileRoute } from '@tanstack/react-router';
import { AnnouncementsModule } from '../../../pages/claude-announcements/announcements-module';

export const Route = createFileRoute('/_authed/notices/')({
  validateSearch: (search: Record<string, unknown>) => ({
    edit: typeof search.edit === 'string' ? Number(search.edit) : undefined,
  }),
  beforeLoad: requireAuth({ permission: 'notice:notice:list' }),
  component: AnnouncementsModule,
});
