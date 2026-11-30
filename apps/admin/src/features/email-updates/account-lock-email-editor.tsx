'use client';

import {
  adminAccountLockEmailControllerList,
  adminAccountLockEmailControllerPreview,
  adminAccountLockEmailControllerSave,
} from '@tripflix/api-client/core-api/account-lock-email/account-lock-email';
import type {
  AccountLockEmailReason,
  AccountLockEmailTemplateDto,
  EmailUpdatePreviewDto,
} from '@tripflix/api-client/core-api/model/index';
import { useApiSession } from '@tripflix/api-client';
import { vi } from '@tripflix/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useRef, useState } from 'react';
import { AdminButton } from '@/ui/button';
import { AdminDialog } from '@/ui/dialog';
import { SelectInput, TextField } from '@/ui/form-field';
import { AdminApiError } from '../shell/api-state';
import { EmailFormatToolbar } from './email-format-toolbar';

const emailCopy = vi.emailUpdates;
const copy = emailCopy.accountLock;
const maxBodyLength = 3000;

export function AccountLockEmailEditor({ active }: { active: boolean }) {
  const { user } = useApiSession();
  const client = useQueryClient();
  const queryKey = ['admin', 'account-lock-email', user?.id] as const;
  const templates = useQuery({
    queryKey,
    enabled: active,
    queryFn: async ({ signal }) => (await adminAccountLockEmailControllerList({ signal })).data,
  });
  const [reason, setReason] = useState<AccountLockEmailReason>('comment_flood');
  const [drafts, setDrafts] = useState<Partial<Record<AccountLockEmailReason, AccountLockEmailTemplateDto>>>(
    {},
  );
  const [preview, setPreview] = useState<EmailUpdatePreviewDto | null>(null);
  const [notice, setNotice] = useState('');
  const [inputError, setInputError] = useState('');
  const field = useRef<HTMLTextAreaElement>(null);
  const bodyId = useId();
  const bodyNoteId = `${bodyId}-note`;
  const saved = templates.data?.find((template) => template.reason === reason);
  const content = drafts[reason] ?? saved;

  const action = useMutation({
    mutationFn: async ({ type, value }: { type: 'save' | 'preview'; value: AccountLockEmailTemplateDto }) =>
      type === 'save'
        ? { type, data: (await adminAccountLockEmailControllerSave(value)).data }
        : { type, data: (await adminAccountLockEmailControllerPreview(value)).data },
    onSuccess: (result) => {
      if (result.type === 'preview') {
        setPreview(result.data);
        return;
      }
      const updated = result.data;
      client.setQueryData<AccountLockEmailTemplateDto[]>(queryKey, (current) =>
        current?.map((entry) => (entry.reason === updated.reason ? updated : entry)),
      );
      setDrafts((current) => ({ ...current, [updated.reason]: undefined }));
      setNotice(copy.saved);
    },
  });

  function edit(patch: Partial<Omit<AccountLockEmailTemplateDto, 'reason'>>) {
    if (!content) return;
    if (patch.body !== undefined && patch.body.length > maxBodyLength) {
      setInputError(copy.bodyTooLong);
      return;
    }
    setDrafts((current) => ({ ...current, [reason]: { ...content, ...patch } }));
    setNotice('');
    setInputError('');
    action.reset();
  }

  if (!active) return null;
  if (templates.isPending) return <output>{copy.loading}</output>;
  if (!content) return <AdminApiError error={templates.error} retry={() => void templates.refetch()} />;

  const ready = Boolean(content.subject.trim() && content.heading.trim() && content.body.trim());
  const dirty =
    content.subject !== saved?.subject || content.heading !== saved?.heading || content.body !== saved?.body;

  return (
    <section
      className="max-w-3xl space-y-5 rounded-adm-lg border border-border bg-background p-5"
      aria-label={copy.tab}
    >
      <p className="text-sm text-text-muted">{copy.description}</p>
      <fieldset className="space-y-4" disabled={action.isPending}>
        <div className="max-w-sm">
          <SelectInput
            label={copy.reason}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value as AccountLockEmailReason);
              setNotice('');
              setInputError('');
              action.reset();
            }}
          >
            {Object.entries(copy.reasons).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectInput>
        </div>
        <TextField
          label={emailCopy.subject}
          value={content.subject}
          maxLength={150}
          onChange={(event) => edit({ subject: event.target.value })}
        />
        <TextField
          label={emailCopy.heading}
          value={content.heading}
          maxLength={150}
          onChange={(event) => edit({ heading: event.target.value })}
        />
        <div className="space-y-2">
          <label htmlFor={bodyId} className="text-xs text-text-muted">
            {emailCopy.customMarkdown}
          </label>
          <EmailFormatToolbar field={field} onChange={(body) => edit({ body })} />
          <textarea
            id={bodyId}
            ref={field}
            rows={8}
            maxLength={maxBodyLength}
            value={content.body}
            aria-describedby={bodyNoteId}
            aria-invalid={Boolean(inputError)}
            onChange={(event) => edit({ body: event.target.value })}
            className="adm-control w-full rounded-adm border border-border bg-background p-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-ink"
          />
          <p id={bodyNoteId} className={inputError ? 'text-xs text-coral-ink' : 'text-xs text-text-muted'}>
            {inputError || copy.bodyHint}
          </p>
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <AdminButton
          disabled={!ready || action.isPending}
          onClick={() => action.mutate({ type: 'preview', value: content })}
        >
          {emailCopy.preview}
        </AdminButton>
        <AdminButton
          variant="primary"
          disabled={!ready || !dirty || action.isPending}
          onClick={() => action.mutate({ type: 'save', value: content })}
        >
          {copy.save}
        </AdminButton>
      </div>
      {notice && (
        <output className="block text-sm text-teal-ink">
          {notice}
        </output>
      )}
      {action.error && <AdminApiError error={action.error} />}
      {preview && (
        <AdminDialog
          title={emailCopy.preview}
          description={preview.subject}
          size="lg"
          onClose={() => setPreview(null)}
          footer={<AdminButton onClick={() => setPreview(null)}>{emailCopy.historyPreviewClose}</AdminButton>}
        >
          <iframe
            className="h-[min(55dvh,520px)] w-full rounded-adm border border-border"
            title={emailCopy.preview}
            srcDoc={preview.html}
            sandbox=""
          />
        </AdminDialog>
      )}
    </section>
  );
}
