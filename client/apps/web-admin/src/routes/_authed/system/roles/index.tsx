import { createFileRoute } from '@tanstack/react-router';
import { RolesModule } from '../../../../pages/claude-roles/roles-module';

export const Route = createFileRoute('/_authed/system/roles/')({
  component: RolesModule,
});
