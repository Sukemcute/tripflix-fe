'use client';

import { useQuery } from '@tanstack/react-query';
import {
  reportExportsControllerDownload,
  reportExportsControllerList,
} from '@tripflix/api-client/core-api/analytics/analytics';
import type { ReportExportDto } from '@tripflix/api-client/core-api/model/index';
import { readEntity } from '@tripflix/api-client';
import { vi } from '@tripflix/i18n';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AdminButton } from '@/ui/button';
import { DataTable, type DataColumn } from '@/ui/data-table';
import { FilterToolbar, SelectField } from '@/ui/filter-toolbar';
import { RefreshIcon } from '@/ui/icons';
import { StatusBadge } from '@/ui/status-badge';
import { EmptyState } from '@/ui/states';
import { readEnumParam } from '@/ui/url-params';
import { useUrlParams } from '@/ui/use-url-params';
import { formatDateTime } from '../ai-usage/ai-usage-format';
import { AdminApiError } from '../shell/api-state';
import { Panel } from '../shell/operations-ui';
import {
  EXPORT_DATA_KINDS,
  EXPORT_PERIODS,
  exportPeriodRange,
  exportProgressLabel,
  exportRequestErrorMessage,
  exportStatusLabel,
  exportStatusTone,
  exportTitle,
  formatBytes,
  isExportActive,
  type ExportDataKind,
  type ExportPeriod,
} from './report-exports-format';
import { REPORT_EXPORTS_QUERY_KEY, useRequestExport } from './use-request-export';

const copy = vi.reportExports;
/** Hỏi lại trạng thái khi còn file đang xuất; không còn thì thôi để không gọi API vô ích. */
const ACTIVE_REFRESH_MS = 2_000;

function DownloadButton({ item }: { item: ReportExportDto }) {
  const [isOpening, setIsOpening] = useState(false);
  const [error, setError] = useState<unknown>(null);
  if (item.status !== 'succeeded') return null;
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <AdminButton
        size="sm"
        disabled={isOpening}
        onClick={async () => {
          setIsOpening(true);
          setError(null);
          try {
            // Link S3 ký sẵn 15 phút: file tải thẳng từ S3, không đi qua máy chủ admin.
            const { data } = await reportExportsControllerDownload(item.id);
            window.location.assign(readEntity(data, ['url']).url);
          } catch (err) {
            setError(err);
          } finally {
            setIsOpening(false);
          }
        }}
      >
        {isOpening ? copy.downloading : copy.download}
      </AdminButton>
      {error ? <AdminApiError error={error} /> : null}
    </span>
  );
}

const columns: DataColumn<ReportExportDto>[] = [
  {
    id: 'file',
    header: copy.columns.file,
    cell: (item) => (
      <span className="block min-w-0">
        <span className="block truncate">{exportTitle(item)}</span>
        <code className="block truncate font-mono text-xs text-text-muted">{item.fileName}</code>
        {item.status === 'failed' && item.error && (
          <span className="block truncate text-xs text-coral-ink">{item.error}</span>
        )}
      </span>
    ),
  },
  {
    id: 'status',
    header: copy.columns.status,
    cell: (item) => <StatusBadge tone={exportStatusTone(item.status)}>{exportStatusLabel(item)}</StatusBadge>,
  },
  {
    id: 'progress',
    header: copy.columns.progress,
    align: 'right',
    hideBelow: 'sm',
    cell: (item) => <span className="tabular-nums">{exportProgressLabel(item)}</span>,
  },
  {
    id: 'size',
    header: copy.columns.size,
    align: 'right',
    hideBelow: 'md',
    cell: (item) => <span className="tabular-nums">{formatBytes(item.fileBytes)}</span>,
  },
  {
    id: 'createdAt',
    header: copy.columns.createdAt,
    hideBelow: 'lg',
    cell: (item) => formatDateTime(item.createdAt),
  },
  { id: 'download', header: '', align: 'right', cell: (item) => <DownloadButton item={item} /> },
];

/** Xuất báo cáo chạy nền (TF123). Chỉ superadmin; API tự chặn người khác. */
export function ReportExportsWorkspace() {
  const { params, update } = useUrlParams();
  const kind = readEnumParam(params.get('kind'), EXPORT_DATA_KINDS, 'booking_funnel') as ExportDataKind;
  const period = readEnumParam(params.get('period'), EXPORT_PERIODS, 'last7') as ExportPeriod;
  const request = useRequestExport();
  const list = useQuery({
    queryKey: REPORT_EXPORTS_QUERY_KEY,
    queryFn: async ({ signal }) => (await reportExportsControllerList({ signal })).data.items,
    refetchInterval: (query) => (query.state.data?.some(isExportActive) ? ACTIVE_REFRESH_MS : false),
    retry: false,
  });
  const requestError = request.isError ? exportRequestErrorMessage(request.error) : null;

  return (
    <div className="space-y-4">
      <Panel title={copy.formTitle} description={copy.periodHint}>
        <div className="space-y-3 p-4">
          <FilterToolbar
            actions={
              <AdminButton
                variant="primary"
                disabled={request.isPending}
                onClick={() => request.mutate({ kind, ...exportPeriodRange(period, Date.now()) })}
              >
                {request.isPending ? copy.submitting : copy.submit}
              </AdminButton>
            }
          >
            <SelectField
              label={copy.kind}
              value={kind}
              options={EXPORT_DATA_KINDS.map((value) => ({ value, label: copy.kinds[value] }))}
              onChange={(value) => update({ kind: value })}
            />
            <SelectField
              label={copy.period}
              value={period}
              options={EXPORT_PERIODS.map((value) => ({ value, label: copy.periods[value] }))}
              onChange={(value) => update({ period: value })}
            />
          </FilterToolbar>
          <output aria-live="polite" className="block text-[13px]">
            {request.isSuccess && (
              <span className="text-teal-ink">{request.data.deduplicated ? copy.deduplicated : copy.created}</span>
            )}
            {requestError && <span className="text-coral-ink">{requestError}</span>}
          </output>
          {request.isError && !requestError && <AdminApiError error={request.error} />}
        </div>
      </Panel>

      <Panel
        title={copy.listTitle}
        description={copy.listHint}
        action={
          <AdminButton size="sm" onClick={() => void list.refetch()} disabled={list.isFetching}>
            <RefreshIcon width={14} height={14} />
            {copy.refresh}
          </AdminButton>
        }
      >
        <AdminApiError error={list.error} retry={() => void list.refetch()} />
        <DataTable
          label={copy.listTitle}
          columns={columns}
          rows={list.data ?? []}
          getRowId={(item) => item.id}
          isLoading={list.isPending}
          empty={<EmptyState title={copy.empty} />}
        />
      </Panel>
    </div>
  );
}

/** Nút "Xuất file CSV" đặt trên trang báo cáo khác: xin xuất đúng khoảng đang xem rồi chuyển sang trang Xuất báo cáo. */
export function ExportThisButton({ kind, range }: { kind: ExportDataKind; range: { from: string; to: string } }) {
  const router = useRouter();
  const request = useRequestExport();
  const requestError = request.isError ? exportRequestErrorMessage(request.error) : null;
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <AdminButton
        disabled={request.isPending}
        onClick={() => request.mutate({ kind, ...range }, { onSuccess: () => router.push(`/exports?kind=${kind}`) })}
      >
        {request.isPending ? copy.submitting : copy.exportThis}
      </AdminButton>
      {requestError && (
        <output aria-live="polite" className="max-w-xs text-right text-xs text-coral-ink">
          {requestError}
        </output>
      )}
      {request.isError && !requestError && <AdminApiError error={request.error} />}
    </span>
  );
}
