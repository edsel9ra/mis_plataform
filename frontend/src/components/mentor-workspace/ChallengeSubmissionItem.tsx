import { useFormatter, useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import type { ChallengeSubmission } from '@/types/mentor-workspace';

export function ChallengeSubmissionItem({ submission }: { submission: ChallengeSubmission }) {
  const t = useTranslations();
  const format = useFormatter();
  const date = submission.submitted_at ?? submission.created_at;
  const reviewed = submission.status === 'reviewed';

  return (
    <div className="min-w-0 space-y-2 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={reviewed ? 'success' : 'default'}>
          {t(reviewed ? 'challenges.submission_reviewed' : 'challenges.submission_submitted')}
        </Badge>
        {date && <time className="text-slate-600" dateTime={date}>{format.dateTime(new Date(date), { dateStyle: 'medium' })}</time>}
      </div>
      {submission.file_url && (
        <a className="break-words font-semibold text-primary-700 underline" href={submission.file_url}>
          {submission.file_name || t('mentor_workspace.open_submission')}
        </a>
      )}
      {submission.note && <p className="whitespace-pre-wrap break-words text-slate-700">{submission.note}</p>}
    </div>
  );
}
