import { requireAuth } from '@mb/app-shell';
import { createFileRoute } from '@tanstack/react-router';
import { ExamPage } from '../../../../features/exam/pages/exam-page';

export const Route = createFileRoute('/_authed/system/exams/')({
  beforeLoad: requireAuth({ permission: 'exam:exam:list' }),
  component: ExamPage,
});
