'use client';

import { adminEmailUpdateControllerUploadImage } from '@tripflix/api-client/core-api/email-updates/email-updates';
import { vi } from '@tripflix/i18n';
import { useId, useRef, useState, type FormEvent, type RefObject } from 'react';
import { AdminButton } from '@/ui/button';
import { AdminDialog } from '@/ui/dialog';
import { TextField } from '@/ui/form-field';
import { EMAIL_IMAGE_ACCEPT, prepareEmailImage } from './email-image-upload';

const copy = vi.emailUpdates.format;

const iconPaths = {
  bold: 'M7 12h6a4 4 0 0 1 0 8H7V4h5a4 4 0 0 1 0 8H7',
  italic: 'M15 4 9 20M12 4h7M5 20h7',
  heading: 'M4 19 9 5l5 14M6 14h6m3 5 3-9 3 9m-5-3h4',
  bullet: 'M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01',
  ordered: 'M10 6h11M10 12h11M10 18h11M4 4h1v4M3 8h4m-4 5a2 2 0 1 1 4 0c0 1-4 3-4 5h4',
  quote: 'M5 12h5V6H4v6c0 4 1 6 4 7m8-7h5V6h-6v6c0 4 1 6 4 7',
  link: 'M10 13a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1m2 6a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  code: 'm8 8-4 4 4 4m8-8 4 4-4 4m-3-11-2 14',
  image: 'M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M15 8h.01',
} as const;

const toolGroups = [
  ['bold', 'italic', 'heading'],
  ['bullet', 'ordered'],
  ['quote', 'code', 'link', 'image'],
] as const;
type InsertKind = 'link' | 'image';
type Selection = { start: number; end: number };

export function EmailFormatToolbar({
  field,
  onChange,
}: {
  field: RefObject<HTMLTextAreaElement | null>;
  onChange: (value: string) => void;
}) {
  const formId = useId();
  const [inserting, setInserting] = useState<{ kind: InsertKind; selection: Selection } | null>(null);
  const [label, setLabel] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [imageSource, setImageSource] = useState<'file' | 'url'>('file');
  const [isUploading, setIsUploading] = useState(false);

  function replace(selection: Selection, replacement: string, highlight?: Selection) {
    const input = field.current;
    if (!input) return;
    onChange(input.value.slice(0, selection.start) + replacement + input.value.slice(selection.end));
    const after = selection.start + replacement.length;
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(highlight?.start ?? after, highlight?.end ?? after);
    });
  }

  function wrap(marker: string, example: string) {
    const input = field.current;
    if (!input) return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const piece = input.value.slice(start, end) || example;
    if (piece.includes('\n')) {
      const formatted = piece
        .split('\n')
        .map((line) => (line.trim() ? marker + line + marker : line))
        .join('\n');
      replace({ start, end }, formatted, { start, end: start + formatted.length });
      return;
    }
    if (
      start !== end &&
      input.value.slice(start - marker.length, start) === marker &&
      input.value.slice(end, end + marker.length) === marker
    ) {
      replace({ start: start - marker.length, end: end + marker.length }, piece, {
        start: start - marker.length,
        end: end - marker.length,
      });
    } else {
      replace({ start, end }, marker + piece + marker, {
        start: start + marker.length,
        end: start + marker.length + piece.length,
      });
    }
  }

  function formatLines(kind: 'heading' | 'bullet' | 'ordered' | 'quote') {
    const input = field.current;
    if (!input) return;
    const start = input.value.slice(0, input.selectionStart).lastIndexOf('\n') + 1;
    const lastCharacter = Math.max(input.selectionStart, input.selectionEnd - 1);
    const nextNewline = input.value.indexOf('\n', lastCharacter);
    const end = nextNewline === -1 ? input.value.length : nextNewline;
    const source =
      input.value.slice(start, end) || (kind === 'ordered' || kind === 'bullet' ? copy.listItem : copy[kind]);
    let number = 0;
    const replacement = source
      .split('\n')
      .map((line) => {
        if (!line.trim()) return '';
        const prefix =
          kind === 'ordered' ? `${++number}. ` : { heading: '## ', bullet: '- ', quote: '> ' }[kind];
        return prefix + line.trim().replace(/^(?:#{1,6}|[-+*>]|\d+[.)])\s+/, '');
      })
      .join('\n');
    replace({ start, end }, replacement, { start, end: start + replacement.length });
  }

  function openInsert(kind: InsertKind) {
    const input = field.current;
    if (!input) return;
    const selection = { start: input.selectionStart, end: input.selectionEnd };
    setLabel(input.value.slice(selection.start, selection.end).trim());
    setAddress('');
    setFile(null);
    setImageSource('file');
    setError('');
    setInserting({ kind, selection });
  }

  async function insert(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!inserting || isUploading) return;
    let url = URL.parse(address.trim());
    const isImage = inserting.kind === 'image';
    if (isImage && imageSource === 'file') {
      if (!file) return;
      setError('');
      setIsUploading(true);
      try {
        const base64 = await prepareEmailImage(file);
        const result = await adminEmailUpdateControllerUploadImage({ base64 });
        url = new URL(result.data.url);
      } catch {
        setError(copy.imageFileError);
        return;
      } finally {
        setIsUploading(false);
      }
    } else if (isImage && url?.protocol !== 'https:') {
      setError(copy.imageUrlError);
      return;
    }

    if (!url || url.username || url.password || !['http:', 'https:'].includes(url.protocol)) {
      setError(isImage ? copy.imageUrlError : copy.linkUrlError);
      return;
    }
    const caption = label.trim().replace(/[\[\]\r\n]+/g, ' ') || (isImage ? copy.image : copy.link);
    const safeUrl = url.href.replace(/\(/g, '%28').replace(/\)/g, '%29');
    const markup = `[${caption}](${safeUrl})`;
    const input = field.current;
    const prefix = input?.value.slice(0, inserting.selection.start).endsWith('\n') ? '' : '\n';
    const suffix = input?.value.slice(inserting.selection.end).startsWith('\n') ? '' : '\n';
    replace(inserting.selection, isImage ? `${prefix}!${markup}${suffix}` : markup);
    setInserting(null);
  }

  const actions: Record<keyof typeof iconPaths, () => void> = {
    bold: () => wrap('**', copy.bold),
    italic: () => wrap('_', copy.italic),
    heading: () => formatLines('heading'),
    bullet: () => formatLines('bullet'),
    ordered: () => formatLines('ordered'),
    quote: () => formatLines('quote'),
    code: () => wrap(String.fromCharCode(96), copy.code),
    link: () => openInsert('link'),
    image: () => openInsert('image'),
  };

  const imageDialog = inserting?.kind === 'image';
  const showFilePicker = imageDialog && imageSource === 'file';
  const canInsert = showFilePicker ? Boolean(file) : Boolean(address.trim());
  return (
    <>
      <div
        role="group"
        aria-label={copy.toolbar}
        className="adm-control -mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-t-adm border border-border bg-surface px-2 py-1"
      >
        {toolGroups.map((group, index) => (
          <div
            key={group[0]}
            className={
              index === 0
                ? 'flex gap-0.5'
                : 'flex items-center gap-0.5 before:mr-2 before:h-4 before:w-px before:bg-border'
            }
          >
            {group.map((tool) => (
              <AdminButton
                key={tool}
                size="icon"
                variant="ghost"
                className="text-ink"
                aria-label={copy[tool]}
                title={copy[tool]}
                onMouseDown={(event) => event.preventDefault()}
                onClick={actions[tool]}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="18"
                  height="18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={tool === 'bold' ? 2.8 : 1.65}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d={iconPaths[tool]} />
                </svg>
              </AdminButton>
            ))}
          </div>
        ))}
      </div>
      {inserting && (
        <AdminDialog
          title={imageDialog ? copy.insertImage : copy.insertLink}
          size="sm"
          onClose={() => setInserting(null)}
          isPending={isUploading}
          footer={
            <>
              <AdminButton disabled={isUploading} onClick={() => setInserting(null)}>
                {vi.adminOperations.cancel}
              </AdminButton>
              <AdminButton type="submit" form={formId} variant="primary" disabled={isUploading || !canInsert}>
                {isUploading ? copy.imageFileUploading : copy.insert}
              </AdminButton>
            </>
          }
        >
          <form id={formId} noValidate className="grid gap-3" onSubmit={(event) => void insert(event)}>
            {imageDialog && (
              <div
                role="group"
                aria-label={copy.imageSource}
                className="grid grid-cols-2 gap-1 rounded-adm bg-surface-muted p-1"
              >
                {(['file', 'url'] as const).map((source) => (
                  <AdminButton
                    key={source}
                    variant={imageSource === source ? 'secondary' : 'ghost'}
                    aria-pressed={imageSource === source}
                    disabled={isUploading}
                    onClick={() => {
                      setImageSource(source);
                      setError('');
                    }}
                  >
                    {source === 'file' ? copy.imageFile : copy.imageUseUrl}
                  </AdminButton>
                ))}
              </div>
            )}
            {showFilePicker ? (
              <div className="grid gap-2 rounded-adm border border-dashed border-border bg-surface px-3 py-3">
                <input
                  ref={fileInput}
                  type="file"
                  hidden
                  aria-label={copy.imageFile}
                  accept={EMAIL_IMAGE_ACCEPT}
                  disabled={isUploading}
                  onChange={(event) => {
                    setFile(event.currentTarget.files?.[0] ?? null);
                    event.currentTarget.value = '';
                    setError('');
                  }}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <AdminButton disabled={isUploading} onClick={() => fileInput.current?.click()}>
                    {file ? copy.imageFileChange : copy.imageFileChoose}
                  </AdminButton>
                  {file && (
                    <AdminButton
                      variant="ghost"
                      disabled={isUploading}
                      onClick={() => {
                        setFile(null);
                        setError('');
                      }}
                    >
                      {copy.imageFileRemove}
                    </AdminButton>
                  )}
                </div>
                <output className="min-w-0 break-all text-sm text-ink">
                  {file ? file.name : copy.imageFileEmpty}
                </output>
                <p className="text-xs text-text-muted">{copy.imageFileHint}</p>
                {error && (
                  <p role="alert" className="text-sm text-coral-ink">
                    {error}
                  </p>
                )}
              </div>
            ) : (
              <TextField
                type="url"
                label={imageDialog ? copy.imageUrl : copy.linkUrl}
                placeholder="https://…"
                value={address}
                onChange={(event) => {
                  setAddress(event.target.value);
                  setError('');
                }}
                {...(error ? { error } : {})}
              />
            )}
            <TextField
              label={imageDialog ? copy.imageAlt : copy.linkText}
              disabled={isUploading}
              value={label}
              onChange={(event) => setLabel(event.target.value)}
            />
          </form>
        </AdminDialog>
      )}
    </>
  );
}
