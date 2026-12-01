import { HttpError } from '@tripflix/api-client';
import type { ReportExportDto } from '@tripflix/api-client/core-api/model/index';
import { vi } from '@tripflix/i18n';
import type { StatusTone } from '@/ui/status-badge';

const copy = vi.reportExports;
const DAY_MS = 86_400_000;
const VN_OFFSET_MS = 7 * 3_600_000;
const count = new Intl.NumberFormat('vi-VN');

export const EXPORT_DATA_KINDS = [
  'booking_funnel',
  'booking_funnel_summary',
  'user_activity',
  'user_activity_summary',
  'ai_usage',
  'ai_usage_summary',
] as const;
export type ExportDataKind = (typeof EXPORT_DATA_KINDS)[number];
export const EXPORT_PERIODS = ['last7', 'last30', 'last90', 'prevMonth'] as const;
export type ExportPeriod = (typeof EXPORT_PERIODS)[number];

const vnDate = (ms: number) => new Date(ms + VN_OFFSET_MS).toISOString().slice(0, 10);

/** Khoảng ngày giờ Việt Nam cho một lựa chọn; "tháng trước" là cả tháng liền trước tháng hiện tại. */
export function exportPeriodRange(period: ExportPeriod, now: number): { from: string; to: string } {
  if (period === 'prevMonth') {
    const today = vnDate(now);
    const firstOfMonth = Date.parse(`${today.slice(0, 7)}-01T00:00:00Z`);
    const lastOfPrev = vnDate(firstOfMonth - DAY_MS - VN_OFFSET_MS);
    return { from: `${lastOfPrev.slice(0, 7)}-01`, to: lastOfPrev };
  }
  const days = { last7: 7, last30: 30, last90: 90 }[period];
  return { from: vnDate(now - (days - 1) * DAY_MS), to: vnDate(now) };
}

export const isExportActive = (item: Pick<ReportExportDto, 'status'>) =>
  item.status === 'queued' || item.status === 'running';

export function exportStatusTone(status: ReportExportDto['status']): StatusTone {
  switch (status) {
    case 'succeeded':
      return 'success';
    case 'running':
      return 'info';
    case 'queued':
      return 'warning';
    case 'failed':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function exportStatusLabel(item: Pick<ReportExportDto, 'status' | 'attempts'>): string {
  // Đang chờ sau một lần lỗi: worker sẽ thử lại, nói rõ để admin không tưởng là kẹt.
  if (item.status === 'queued' && item.attempts > 0) return copy.retrying(item.attempts + 1);
  return copy.statuses[item.status];
}

export function exportProgressLabel(item: Pick<ReportExportDto, 'status' | 'progressRows' | 'expectedRows' | 'rowCount'>) {
  if (item.status === 'succeeded' && item.rowCount !== null) return copy.rows(count.format(item.rowCount));
  if (item.expectedRows) return copy.rowsOf(count.format(item.progressRows), count.format(item.expectedRows));
  return copy.rows(count.format(item.progressRows));
}

export function formatBytes(bytes: number | null): string {
  if (bytes === null) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} KB`;
  return `${(bytes / 1024 / 1024).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} MB`;
}

export function exportTitle(item: Pick<ReportExportDto, 'kind' | 'params'>): string {
  const kind = copy.kinds[item.kind];
  if (item.params.from && item.params.to) return `${kind} · ${item.params.from} → ${item.params.to}`;
  if (item.params.rows !== null) return `${kind} · ${count.format(item.params.rows)} dòng`;
  return kind;
}

export type ExportRequestErrorKind = 'busy' | 'userLimit' | 'invalid' | 'other';

/** Đọc lỗi khi xin xuất: 503 hàng đợi đầy, 429 quá nhiều file chưa xong (đều có thời gian chờ), 400 tham số sai. */
export function readExportRequestError(error: unknown): { kind: ExportRequestErrorKind; retryAfterSeconds: number } {
  if (!(error instanceof HttpError)) return { kind: 'other', retryAfterSeconds: 0 };
  const seconds = (error.body as { retryAfterSeconds?: unknown } | null)?.retryAfterSeconds;
  const retryAfterSeconds = typeof seconds === 'number' && seconds > 0 ? Math.ceil(seconds) : 30;
  if (error.status === 503) return { kind: 'busy', retryAfterSeconds };
  if (error.status === 429) return { kind: 'userLimit', retryAfterSeconds };
  if (error.status === 400) return { kind: 'invalid', retryAfterSeconds: 0 };
  return { kind: 'other', retryAfterSeconds: 0 };
}

export function exportRequestErrorMessage(error: unknown): string | null {
  const { kind, retryAfterSeconds } = readExportRequestError(error);
  if (kind === 'busy') return copy.busy(retryAfterSeconds);
  if (kind === 'userLimit') return copy.userLimit(retryAfterSeconds);
  if (kind === 'invalid') return copy.invalid;
  return null;
}
