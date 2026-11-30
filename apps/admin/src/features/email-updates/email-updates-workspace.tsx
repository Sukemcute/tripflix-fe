'use client';

import { HttpError, useApiSession } from '@tripflix/api-client';
import * as emailUpdates from '@tripflix/api-client/core-api/email-updates/email-updates';
import type {
  EmailUpdateContentDto,
  EmailUpdateDraftDto,
  EmailUpdatePublicationDto,
  EmailUpdateTemplate,
  EmailUpdateWorkspaceDto,
} from '@tripflix/api-client/core-api/model/index';
import { t, vi } from '@tripflix/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useRef, useState, type ChangeEvent, type ClipboardEvent } from 'react';
import { AdminButton } from '@/ui/button';
import { AdminDialog, ConfirmDialog } from '@/ui/dialog';
import { SelectInput, TextField } from '@/ui/form-field';
import { TabPanel, Tabs } from '@/ui/tabs';
import { AdminApiError } from '../shell/api-state';
import { EmailFormatToolbar } from './email-format-toolbar';
import { AccountLockEmailEditor } from './account-lock-email-editor';

const copy = vi.emailUpdates;
const panelClass = 'min-w-0 rounded-adm-lg border border-border bg-background p-5';
const templateOptions = Object.keys(copy.templates) as EmailUpdateTemplate[];
const colors = ['textColor', 'accentColor', 'buttonTextColor'] as const;
const MAX_CUSTOM_TEMPLATE_LENGTH = 12_000;
const dateFormat = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' });

type WorkspaceTab = 'compose' | 'drafts' | 'account-lock';
type Action = 'save' | 'preview' | 'test' | 'publish';
type DraftEdits = { version: string | null; content: EmailUpdateContentDto };

export function EmailUpdatesWorkspace() {
  const { user } = useApiSession();
  const [tab, setTab] = useState<WorkspaceTab>('compose');
  const tabsId = useId();
  const [template, setTemplate] = useState<EmailUpdateTemplate>('feature');
  const [selectedPublication, setSelectedPublication] = useState<EmailUpdatePublicationDto | null>(null);
  const [editsByTemplate, setEditsByTemplate] = useState<
    Partial<Record<EmailUpdateTemplate, DraftEdits | null>>
  >({});
  const queryKey = ['admin', 'email-updates', user?.id] as const;
  const workspace = useQuery({
    queryKey,
    queryFn: async ({ signal }) =>
      (await emailUpdates.adminEmailUpdateControllerGetWorkspace({ signal })).data,
  });
  const client = useQueryClient();

  if (!workspace.data) {
    return workspace.isPending ? (
      <output>{copy.loading}</output>
    ) : (
      <AdminApiError error={workspace.error} retry={() => void workspace.refetch()} />
    );
  }

  const draft = workspace.data.drafts.find((candidate) => candidate.template === template);
  const savedDrafts = workspace.data.drafts.filter(
    (candidate) => candidate.version !== null && !candidate.isPublished,
  );
  return (
    <div className="space-y-6">
      <Tabs<WorkspaceTab>
        label={copy.title}
        idPrefix={tabsId}
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'compose', label: copy.editor },
          { id: 'drafts', label: copy.drafts, count: savedDrafts.length },
          { id: 'account-lock', label: copy.accountLock.tab },
        ]}
      />
      <div hidden={tab !== 'compose'}>
        <TabPanel idPrefix={tabsId} active="compose">
          <div className="space-y-6">
            <div className="max-w-sm">
              <SelectInput
                label={copy.template}
                value={template}
                onChange={(event) => setTemplate(event.target.value as EmailUpdateTemplate)}
              >
                {templateOptions.map((option) => (
                  <option key={option} value={option}>
                    {copy.templates[option]}
                  </option>
                ))}
              </SelectInput>
            </div>
            {draft && (
              <EmailUpdateEditor
                key={template}
                draft={draft}
                edits={editsByTemplate[template] ?? null}
                onEdit={(edits) => setEditsByTemplate((current) => ({ ...current, [template]: edits }))}
                onSaved={(saved) =>
                  client.setQueryData<EmailUpdateWorkspaceDto>(
                    queryKey,
                    (current) =>
                      current && {
                        ...current,
                        drafts: current.drafts.map((entry) =>
                          entry.template === saved.template ? saved : entry,
                        ),
                      },
                  )
                }
                onPublished={(publication) => {
                  client.setQueryData<EmailUpdateWorkspaceDto>(
                    queryKey,
                    (current) =>
                      current && {
                        ...current,
                        drafts: current.drafts.map((entry) =>
                          entry.version === publication.id ? { ...entry, isPublished: true } : entry,
                        ),
                        history: [
                          publication,
                          ...current.history.filter((entry) => entry.id !== publication.id),
                        ].slice(0, 25),
                      },
                  );
                  void client.invalidateQueries({ queryKey, exact: true });
                }}
                onReload={() => {
                  void workspace.refetch();
                }}
              />
            )}
            <section className={panelClass} aria-labelledby="email-update-history">
              <h2 className="font-semibold" id="email-update-history">
                {copy.history}
              </h2>
              {workspace.data.history.length === 0 ? (
                <p className="mt-3 text-sm text-text-muted">{copy.historyEmpty}</p>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[480px] text-left text-sm">
                    <thead className="text-text-muted">
                      <tr>
                        <th scope="col" className="py-2 pr-4 font-medium">
                          {copy.subject}
                        </th>
                        <th scope="col" className="py-2 pr-4 font-medium">
                          {copy.template}
                        </th>
                        <th scope="col" className="py-2 pr-4 font-medium">
                          {copy.publishedAt}
                        </th>
                        <th scope="col" className="py-2 pr-4 font-medium">
                          {copy.recipientCount}
                        </th>
                        <th scope="col" className="w-px">
                          <span className="sr-only">{copy.historyPreview}</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {workspace.data.history.map((publication) => (
                        <tr key={publication.id} className="border-t border-border">
                          <td className="py-2.5 pr-4">{publication.subject}</td>
                          <td className="py-2.5 pr-4">
                            {publication.template === 'custom'
                              ? copy.customHistory
                              : copy.templates[publication.template]}
                          </td>
                          <td className="py-2.5 pr-4">
                            <time dateTime={publication.publishedAt}>
                              {dateFormat.format(new Date(publication.publishedAt))}
                            </time>
                          </td>
                          <td className="py-2.5 pr-4">
                            {publication.recipientCount.toLocaleString('vi-VN')}
                          </td>
                          <td className="py-2.5 text-right">
                            <AdminButton
                              size="sm"
                              aria-label={t('emailUpdates.historyPreviewFor', {
                                subject: publication.subject,
                              })}
                              onClick={() => setSelectedPublication(publication)}
                            >
                              {copy.historyPreview}
                            </AdminButton>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </TabPanel>
      </div>
      <div hidden={tab !== 'drafts'}>
        <TabPanel idPrefix={tabsId} active="drafts">
          <section className={panelClass}>
            {savedDrafts.length === 0 ? (
              <p className="text-sm text-text-muted">{copy.draftsEmpty}</p>
            ) : (
              <ul className="divide-y divide-border">
                {savedDrafts.map(({ template: draftTemplate, content }) => {
                  const subject = content.subject || copy.untitledDraft;
                  return (
                    <li
                      key={draftTemplate}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="break-words text-sm font-medium">{subject}</p>
                        <p className="mt-1 text-xs text-text-muted">{copy.templates[draftTemplate]}</p>
                      </div>
                      <AdminButton
                        aria-label={t('emailUpdates.openDraftFor', {
                          subject,
                          template: copy.templates[draftTemplate],
                        })}
                        onClick={() => {
                          setTemplate(draftTemplate);
                          setTab('compose');
                          requestAnimationFrame(() =>
                            document.getElementById(`${tabsId}-tab-compose`)?.focus(),
                          );
                        }}
                      >
                        {copy.openDraft}
                      </AdminButton>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </TabPanel>
      </div>
      <div hidden={tab !== 'account-lock'}>
        <TabPanel idPrefix={tabsId} active="account-lock">
          <AccountLockEmailEditor active={tab === 'account-lock'} />
        </TabPanel>
      </div>
      {selectedPublication && (
        <PublishedEmailPreview
          key={selectedPublication.id}
          publication={selectedPublication}
          onClose={() => setSelectedPublication(null)}
        />
      )}
    </div>
  );
}

function PublishedEmailPreview({
  publication,
  onClose,
}: {
  publication: EmailUpdatePublicationDto;
  onClose: () => void;
}) {
  const { user } = useApiSession();
  const preview = useQuery({
    queryKey: ['admin', 'email-updates', user?.id, 'history-preview', publication.id],
    queryFn: async ({ signal }) =>
      (await emailUpdates.adminEmailUpdateControllerGetPublicationPreview(publication.id, { signal })).data,
  });

  return (
    <AdminDialog
      title={copy.historyPreviewTitle}
      description={publication.subject}
      size="lg"
      onClose={onClose}
      footer={<AdminButton onClick={onClose}>{copy.historyPreviewClose}</AdminButton>}
    >
      <div className="grid gap-3">
        <p className="text-xs text-text-muted">
          <time dateTime={publication.publishedAt}>
            {dateFormat.format(new Date(publication.publishedAt))}
          </time>
          {' · '}
          {t('emailUpdates.historyPreviewRecipients', {
            count: publication.recipientCount.toLocaleString('vi-VN'),
          })}
        </p>
        {preview.isPending && <output>{copy.historyPreviewLoading}</output>}
        {preview.isError && <AdminApiError error={preview.error} retry={() => void preview.refetch()} />}
        {preview.data && (
          <>
            {preview.data.isReconstructed && (
              <p className="text-xs text-text-muted">{copy.historyPreviewReconstructed}</p>
            )}
            <iframe
              className="h-[min(55dvh,520px)] w-full rounded-adm border border-border"
              title={copy.historyPreviewTitle}
              srcDoc={preview.data.html}
              sandbox=""
            />
          </>
        )}
      </div>
    </AdminDialog>
  );
}

function EmailUpdateEditor({
  draft,
  edits,
  onEdit,
  onSaved,
  onPublished,
  onReload,
}: {
  draft: EmailUpdateDraftDto;
  edits: DraftEdits | null;
  onEdit: (edits: DraftEdits | null) => void;
  onSaved: (draft: EmailUpdateDraftDto) => void;
  onPublished: (publication: EmailUpdateWorkspaceDto['history'][number]) => void;
  onReload: () => void;
}) {
  const bodyId = useId();
  const bodyField = useRef<HTMLTextAreaElement>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [preview, setPreview] = useState<{ signature: string; html: string; subject: string } | null>(null);
  const [notice, setNotice] = useState('');
  const [inputError, setInputError] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const request = useRef<{ signature: string; key: string } | null>(null);
  const content = edits?.content ?? draft.content;
  const signature = JSON.stringify(content);
  const isDirty = Boolean(edits && signature !== JSON.stringify(draft.content));
  const isCustom = draft.template === 'custom';
  const isReady =
    Boolean(content.subject.trim()) &&
    (isCustom
      ? Boolean(content.customMarkdown?.trim())
      : Boolean(content.heading.trim() && content.body.trim()) &&
        Boolean(content.buttonLabel.trim()) === Boolean(content.buttonUrl.trim()));
  const isPublishable = Boolean(draft.version && !isDirty && isReady && !draft.isPublished);

  const operation = useMutation({
    mutationFn: async (action: Action) => {
      const input = { template: draft.template, content };
      const expectedVersion = edits ? edits.version : draft.version;
      const actionSignature = JSON.stringify([action, input, expectedVersion]);
      if (request.current?.signature !== actionSignature) {
        request.current = {
          signature: actionSignature,
          key: globalThis.crypto?.randomUUID?.() ?? `email-update-${Date.now()}-${Math.random()}`,
        };
      }
      const options = { headers: { 'Idempotency-Key': request.current.key } };
      switch (action) {
        case 'save': {
          const { data } = await emailUpdates.adminEmailUpdateControllerSaveDraft(
            { ...input, expectedVersion },
            options,
          );
          return { action, data };
        }
        case 'preview': {
          const { data } = await emailUpdates.adminEmailUpdateControllerPreview(input);
          return { action, data: { ...data, signature } };
        }
        case 'test':
          await emailUpdates.adminEmailUpdateControllerSendTest(input, options);
          return { action };
        case 'publish': {
          if (!isPublishable || !draft.version) throw new Error(copy.saveBeforePublish);
          const { data } = await emailUpdates.adminEmailUpdateControllerPublish(
            { template: draft.template, version: draft.version },
            options,
          );
          return { action, data };
        }
      }
    },
    onMutate: () => setNotice(''),
    onSuccess: (result) => {
      request.current = null;
      switch (result.action) {
        case 'save':
          onEdit(null);
          onSaved(result.data);
          setNotice(copy.draftSaved);
          break;
        case 'preview':
          setPreview(result.data);
          break;
        case 'test':
          setNotice(copy.testQueued);
          break;
        case 'publish':
          setIsConfirming(false);
          onPublished(result.data);
          setNotice(t('emailUpdates.queued', { count: result.data.recipientCount.toLocaleString('vi-VN') }));
          break;
      }
    },
    onError: () => setIsConfirming(false),
  });

  function edit(patch: Partial<EmailUpdateContentDto>) {
    const next = { ...content, ...patch };
    if (patch.customMarkdown !== undefined) delete next.customHtml;
    onEdit({ version: edits ? edits.version : draft.version, content: next });
    setNotice('');
    setInputError('');
    operation.reset();
  }

  function formatBody(value: string) {
    if (value.length > (isCustom ? MAX_CUSTOM_TEMPLATE_LENGTH : 4000)) {
      setInputError(isCustom ? copy.markdownTooLong : copy.format.bodyTooLong);
      return;
    }
    edit(isCustom ? { customMarkdown: value } : { body: value, bodyFormat: 'markdown' });
  }

  function pasteTemplate(event: ClipboardEvent<HTMLTextAreaElement>) {
    const plain = event.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n');
    if (!plain) return;
    event.preventDefault();
    const { selectionStart, selectionEnd, value } = event.currentTarget;
    const next = value.slice(0, selectionStart) + plain + value.slice(selectionEnd);
    if (next.length > MAX_CUSTOM_TEMPLATE_LENGTH) {
      setInputError(copy.markdownTooLong);
      return;
    }
    edit({ customMarkdown: next });
    const field = event.currentTarget;
    const caret = selectionStart + plain.length;
    requestAnimationFrame(() => field.setSelectionRange(caret, caret));
  }

  async function importMarkdown(event: ChangeEvent<HTMLInputElement>) {
    const field = event.currentTarget;
    const file = field.files?.[0];
    field.value = '';
    if (!file) return;
    if (!/\.(md|markdown)$/i.test(file.name)) {
      setInputError(copy.markdownFileType);
      return;
    }
    if (file.size > MAX_CUSTOM_TEMPLATE_LENGTH * 4) {
      setInputError(copy.markdownTooLong);
      return;
    }
    setIsImporting(true);
    try {
      const source = (await file.text()).replace(/\r\n?/g, '\n');
      if (source.length > MAX_CUSTOM_TEMPLATE_LENGTH) {
        setInputError(copy.markdownTooLong);
        return;
      }
      edit({ customMarkdown: source });
    } catch {
      setInputError(copy.markdownFileUnreadable);
    } finally {
      setIsImporting(false);
    }
  }

  const error = operation.error instanceof HttpError ? operation.error : null;
  const errorBody = error?.body as
    { message?: unknown; code?: string; errors?: { field: string; message: string }[] } | null | undefined;
  const isConflict = errorBody?.code === 'email_update_draft_conflict';

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <section className={panelClass} aria-labelledby="email-update-editor">
        <h2 className="mb-4 font-semibold" id="email-update-editor">
          {copy.editor}
        </h2>
        <fieldset disabled={operation.isPending || isImporting} className="grid gap-4">
          <TextField
            label={copy.subject}
            maxLength={150}
            value={content.subject}
            onChange={(event) => edit({ subject: event.target.value })}
          />
          {isCustom ? (
            <div className="grid gap-1.5">
              <label htmlFor={bodyId} className="text-xs text-text-muted">
                {copy.customMarkdown}
              </label>
              <EmailFormatToolbar field={bodyField} onChange={formatBody} />
              <textarea
                ref={bodyField}
                id={bodyId}
                aria-describedby={bodyId + '-hint'}
                className="adm-control min-h-60 w-full rounded-b-adm border border-t-0 border-border bg-background p-3 font-mono text-sm text-ink focus-visible:outline-teal-ink"
                rows={10}
                maxLength={MAX_CUSTOM_TEMPLATE_LENGTH}
                placeholder={copy.customMarkdownPlaceholder}
                value={content.customMarkdown ?? ''}
                onChange={(event) => edit({ customMarkdown: event.target.value })}
                onPaste={pasteTemplate}
              />
              <p id={bodyId + '-hint'} className="text-xs text-text-muted">
                {copy.customMarkdownHint}
              </p>
              <label className="grid max-w-sm gap-1.5 text-xs text-text-muted">
                {copy.chooseMarkdownFile}
                <input
                  type="file"
                  accept=".md,.markdown"
                  className="adm-control rounded-adm border border-border bg-background text-sm text-ink file:mr-3 file:border-0 file:bg-surface-muted file:px-3 file:py-2"
                  onChange={(event) => void importMarkdown(event)}
                />
              </label>
              {content.customHtml && !content.customMarkdown && (
                <p className="text-xs text-text-muted">{copy.legacyTemplateHint}</p>
              )}
            </div>
          ) : (
            <>
              <TextField
                label={copy.heading}
                maxLength={150}
                value={content.heading}
                onChange={(event) => edit({ heading: event.target.value })}
              />
              <div className="grid gap-1.5">
                <label htmlFor={bodyId} className="text-xs text-text-muted">
                  {copy.body}
                </label>
                <EmailFormatToolbar field={bodyField} onChange={formatBody} />
                <textarea
                  ref={bodyField}
                  id={bodyId}
                  className="adm-control min-h-36 w-full rounded-b-adm border border-t-0 border-border bg-background p-3 text-sm text-ink focus-visible:outline-teal-ink"
                  rows={6}
                  maxLength={4000}
                  value={content.body}
                  onChange={(event) => edit({ body: event.target.value })}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {colors.map((color) => (
                  <div key={color} className="flex items-end gap-2">
                    <input
                      type="color"
                      aria-label={copy[color]}
                      className="h-9 w-11 shrink-0 cursor-pointer rounded-adm border border-border bg-background p-1"
                      value={content[color]}
                      onChange={(event) => edit({ [color]: event.target.value })}
                    />
                    <span className="min-w-0 pb-0.5 text-xs text-text-muted">
                      {copy[color]}
                      <br />
                      <span className="font-mono text-ink">{content[color].toUpperCase()}</span>
                    </span>
                  </div>
                ))}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField
                  label={copy.buttonLabel}
                  maxLength={60}
                  value={content.buttonLabel}
                  onChange={(event) => edit({ buttonLabel: event.target.value })}
                />
                <TextField
                  label={copy.buttonUrl}
                  type="url"
                  maxLength={500}
                  value={content.buttonUrl}
                  onChange={(event) => edit({ buttonUrl: event.target.value })}
                />
              </div>
              <p className="-mt-2 text-xs text-text-muted">{copy.buttonHint}</p>
            </>
          )}
          {inputError && (
            <p className="text-sm text-coral-ink" role="alert">
              {inputError}
            </p>
          )}
          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            <AdminButton disabled={!isDirty} onClick={() => operation.mutate('save')}>
              {copy.saveDraft}
            </AdminButton>
            <AdminButton disabled={!isReady} onClick={() => operation.mutate('preview')}>
              {copy.preview}
            </AdminButton>
            <AdminButton disabled={!isReady} onClick={() => operation.mutate('test')}>
              {copy.sendTest}
            </AdminButton>
            <AdminButton variant="primary" disabled={!isPublishable} onClick={() => setIsConfirming(true)}>
              {copy.publish}
            </AdminButton>
          </div>
        </fieldset>
        <p className="mt-3 min-h-5 text-xs text-text-muted">
          {!isReady
            ? isCustom
              ? copy.customReadyHint
              : copy.readyHint
            : isDirty
              ? copy.saveBeforePublish
              : draft.isPublished
                ? copy.alreadyPublished
                : ''}
        </p>
        {operation.isPending && <output className="mt-2 block text-sm">{vi.adminOperations.saving}</output>}
        {notice && <output className="mt-2 block text-sm text-teal-ink">{notice}</output>}
        {operation.error && (
          <div className="mt-2">
            {typeof errorBody?.message === 'string' ? (
              <div role="alert" className="space-y-2 rounded-adm bg-coral-tint p-3 text-sm text-coral-ink">
                <p>{errorBody.message}</p>
                {errorBody.errors?.map(({ field, message }) => (
                  <p key={field + message}>{message}</p>
                ))}
                {isConflict && (
                  <AdminButton
                    size="sm"
                    onClick={() => {
                      onEdit(null);
                      operation.reset();
                      onReload();
                    }}
                  >
                    {copy.reloadDraft}
                  </AdminButton>
                )}
              </div>
            ) : (
              <AdminApiError error={operation.error} />
            )}
          </div>
        )}
      </section>
      <section className={panelClass} aria-labelledby="email-update-preview">
        <h2 className="mb-4 font-semibold" id="email-update-preview">
          {copy.preview}
        </h2>
        {preview?.signature === signature ? (
          <>
            <p className="mb-3 break-words text-sm font-medium">{preview.subject}</p>
            <iframe
              className="h-[480px] w-full rounded-adm border border-border"
              title={copy.preview}
              srcDoc={preview.html}
              sandbox=""
            />
          </>
        ) : (
          <p className="rounded-adm border border-dashed border-border bg-surface-muted p-5 text-sm text-text-muted">
            {copy.previewEmpty}
          </p>
        )}
      </section>
      {isConfirming && (
        <ConfirmDialog
          title={copy.confirmPublish}
          description={copy.audience}
          confirmLabel={copy.publish}
          isPending={operation.isPending}
          onConfirm={() => operation.mutate('publish')}
          onClose={() => setIsConfirming(false)}
        />
      )}
    </div>
  );
}
