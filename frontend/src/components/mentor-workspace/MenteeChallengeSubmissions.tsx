'use client';

import { useId, useState } from 'react';
import { useTranslations } from 'next-intl';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ChallengeSubmissionItem } from '@/components/mentor-workspace/ChallengeSubmissionItem';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FileUploadField } from '@/components/ui/file-upload-field';
import { Textarea } from '@/components/ui/textarea';
import { useChallengeFeedback, useChallengeSubmissions, useCreateChallengeSubmission } from '@/hooks/use-challenges';
import { SUPPORTED_MEDIA_TYPES } from '@/lib/media-types';
import { challengeSubmissionSchema, type ChallengeSubmissionInput, type ChallengeSubmissionValues } from '@/lib/schemas/mentor-workspace';
import { validationMessage } from '@/lib/validation-message';
import type { MentorChallenge } from '@/types/mentor-workspace';

const ACCEPT = [...SUPPORTED_MEDIA_TYPES].join(',');

export function MenteeChallengeSubmissions({ challenge, relationshipId, menteeId }: {
  challenge: MentorChallenge;
  relationshipId: string;
  menteeId: string;
}) {
  const t = useTranslations();
  const [expanded, setExpanded] = useState(false);
  const accepting = challenge.status !== 'completed' && challenge.status !== 'canceled';

  return (
    <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
      <Button type="button" size="sm" variant="outline" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {t(accepting ? 'challenges.submission_title' : 'mentor_workspace.submissions')}
      </Button>
      {expanded && <SubmissionActivity challenge={challenge} relationshipId={relationshipId} menteeId={menteeId} accepting={accepting} />}
    </div>
  );
}

function SubmissionActivity({ challenge, relationshipId, menteeId, accepting }: {
  challenge: MentorChallenge;
  relationshipId: string;
  menteeId: string;
  accepting: boolean;
}) {
  const t = useTranslations();
  const submissions = useChallengeSubmissions(challenge.id);
  const feedback = useChallengeFeedback(challenge.id, Boolean(challenge.can_view_feedback));

  return (
    <div className="min-w-0 space-y-4">
      {accepting && <SubmissionForm challenge={challenge} relationshipId={relationshipId} menteeId={menteeId} />}
      {submissions.isLoading ? <p role="status" className="text-sm text-slate-600">{t('common.loading')}</p> : null}
      {(submissions.isError || feedback.isError) && (
        <Alert variant="error">
          <p>{t('challenges.submission_load_error')}</p>
          <Button type="button" size="sm" variant="outline" onClick={() => {
            if (submissions.isError) void submissions.refetch();
            if (feedback.isError) void feedback.refetch();
          }}>{t('progress.retry')}</Button>
        </Alert>
      )}
      {submissions.data?.length === 0 && <p className="text-sm text-slate-600">{t('mentor_workspace.no_submissions')}</p>}
      {Boolean(submissions.data?.length) && (
        <ul aria-label={t('mentor_workspace.submissions')} className="space-y-2">
          {submissions.data?.map((submission) => (
            <li key={submission.id} className="space-y-3 rounded-xl bg-slate-50 p-3">
              <ChallengeSubmissionItem submission={submission} />
              {feedback.data?.filter((entry) => entry.challenge_submission_id === submission.id).map((entry) => (
                <div key={entry.id} className="space-y-1 border-t border-slate-200 pt-2 text-sm">
                  <p className="font-semibold text-slate-900">{t('mentor_workspace.feedback_note')}</p>
                  {entry.note && <p className="whitespace-pre-wrap break-words text-slate-700">{entry.note}</p>}
                  {entry.file_url && (
                    <a className="break-words text-primary-700 underline" href={entry.file_url}>
                      {entry.file_name || t('mentor_workspace.feedback_file')}
                    </a>
                  )}
                </div>
              ))}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SubmissionForm({ challenge, relationshipId, menteeId }: {
  challenge: MentorChallenge;
  relationshipId: string;
  menteeId: string;
}) {
  const t = useTranslations();
  const noteId = useId();
  const mutation = useCreateChallengeSubmission(challenge.id, relationshipId, menteeId);
  const [fileName, setFileName] = useState('');
  const form = useForm<ChallengeSubmissionInput, unknown, ChallengeSubmissionValues>({
    resolver: zodResolver(challengeSubmissionSchema),
    defaultValues: { note: '', file: undefined },
  });

  async function submit(values: ChallengeSubmissionValues) {
    try {
      await mutation.mutateAsync(values);
      form.reset();
      setFileName('');
    } catch {
      // The mutation error is rendered below.
    }
  }

  function clearSuccess() {
    if (mutation.isSuccess) mutation.reset();
  }

  return (
    <form onChange={clearSuccess} onSubmit={(event) => {
      clearSuccess();
      void form.handleSubmit(submit)(event);
    }} className="space-y-3">
      {challenge.can_upload_submission ? (
        <FileUploadField
          label={t('mentor_workspace.submission_file')}
          hint={fileName || t('challenges.submission_file_hint')}
          accept={ACCEPT}
          disabled={mutation.isPending}
          error={validationMessage(form.formState.errors.file?.message, t)}
          {...form.register('file', { onChange: (event) => setFileName(event.target.files?.[0]?.name ?? '') })}
        />
      ) : <p className="text-sm text-slate-600">{t('challenges.submission_note_only')}</p>}
      <Textarea
        id={noteId}
        label={t('mentor_workspace.submission_note')}
        rows={3}
        disabled={mutation.isPending}
        error={validationMessage(form.formState.errors.note?.message, t)}
        {...form.register('note')}
      />
      {mutation.isError && <Alert variant="error">{t('challenges.submission_save_error')}</Alert>}
      {mutation.isSuccess && <Alert variant="success">{t('challenges.submission_success')}</Alert>}
      <Button type="submit" loading={mutation.isPending}>{t('challenges.submission_send')}</Button>
    </form>
  );
}
