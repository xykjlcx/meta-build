import { createFileRoute } from '@tanstack/react-router';
import { ClaudeProfilePage } from '../../pages/claude-profile/profile-module';

export const Route = createFileRoute('/_authed/profile')({
  component: ClaudeProfilePage,
});
