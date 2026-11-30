'use client';

import { useQuery } from '@tanstack/react-query';
import { observabilityControllerGetPipeline } from '@tripflix/api-client/core-api/analytics/analytics';
import type {
  DeadLetterEntryDto,
  PipelineGroupDto,
  PipelineHealthDto,
  PipelineThroughputDto,
} from '@tripflix/api-client/core-api/model/index';
import { vi } from '@tripflix/i18n';
import { DataTable, type DataColumn } from '@/ui/data-table';
import { MetricStrip } from '@/ui/metric-strip';
import { EmptyState, LoadingState } from '@/ui/states';
import { StatusBadge } from '@/ui/status-badge';
import { AdminApiError } from '../shell/api-state';
import { Panel } from '../shell/operations-ui';
import { formatMetric, formatTime } from './metric-chart';
import { formatAgo, isPipelineStatus, pipelineTone, shortStream } from './pipeline-health-format';
import styles from './analytics.module.css';

const copy = vi.analytics.eventPipeline;
type Range = '15m' | '1h' | '6h' | '24h';
type GroupRow = PipelineGroupDto & { throughput?: PipelineThroughputDto };

const statusLabel = (status: string) => (isPipelineStatus(status) ? copy.status[status] : status);
const statusHelp = (status: string) => (isPipelineStatus(status) ? copy.statusHelp[status] : undefined);
const numberOrNone = (value: number | null | undefined) =>
  value == null ? vi.analytics.none : formatMetric(value, 0);

/** Đọc sức khoẻ dây chuyền (TF122): trạng thái tức thời từ Redis, số đã xử lý từ Prometheus. */
export function usePipelineHealth(range: Range, interval: number | false) {
  return useQuery({
    queryKey: ['analytics', 'pipeline', range],
    queryFn: async ({ signal }) => (await observabilityControllerGetPipeline({ range }, { signal })).data,
    refetchInterval: interval,
    refetchIntervalInBackground: false,
    retry: false,
  });
}

/** Báo động hiện ở mọi tab khi có group đứng: API vẫn chạy nhưng số liệu đang thiếu dần. */
export function PipelineAlert({ health }: { health: PipelineHealthDto | undefined }) {
  const stalled = health?.groups.filter((group) => group.status === 'stalled') ?? [];
  if (stalled.length === 0) return null;
  return (
    <output
      role="alert"
      className="block rounded-adm border border-border bg-coral-tint px-3 py-2 text-[13px] text-coral-ink"
    >
      <strong className="font-semibold">{copy.stalledAlert}</strong>
      <p className="mt-0.5">
        {copy.stalledAlertBody}{' '}
        {stalled
          .map(
            (group) =>
              `${group.group} (${shortStream(group.stream)}, ${numberOrNone(group.lag)} ${copy.columns.lag.toLowerCase()})`,
          )
          .join(', ')}
      </p>
    </output>
  );
}

const groupColumns: DataColumn<GroupRow>[] = [
  {
    id: 'group',
    header: copy.columns.group,
    cell: (row) => (
      <span className="block">
        <span className="block">{row.group}</span>
        <code className={`${styles.mono} block text-xs text-text-muted`}>{shortStream(row.stream)}</code>
      </span>
    ),
  },
  {
    id: 'status',
    header: copy.columns.status,
    cell: (row) => (
      <span title={statusHelp(row.status)}>
        <StatusBadge tone={pipelineTone(row.status)}>{statusLabel(row.status)}</StatusBadge>
      </span>
    ),
  },
  { id: 'lag', header: copy.columns.lag, align: 'right', cell: (row) => numberOrNone(row.lag) },
  {
    id: 'pending',
    header: copy.columns.pending,
    align: 'right',
    hideBelow: 'sm',
    cell: (row) => formatMetric(row.pending, 0),
  },
  {
    id: 'consumers',
    header: copy.columns.consumers,
    align: 'right',
    cell: (row) => `${row.activeConsumers}/${row.totalConsumers}`,
  },
  {
    id: 'lastDelivered',
    header: copy.columns.lastDelivered,
    hideBelow: 'md',
    cell: (row) =>
      row.lastDeliveredAgoMs === null ? copy.never : `${formatAgo(row.lastDeliveredAgoMs)} ${copy.ago}`,
  },
  {
    id: 'processed',
    header: copy.columns.processed,
    align: 'right',
    hideBelow: 'lg',
    cell: (row) => numberOrNone(row.throughput?.processed),
  },
  {
    id: 'retried',
    header: copy.columns.retried,
    align: 'right',
    hideBelow: 'lg',
    cell: (row) => numberOrNone(row.throughput?.retried),
  },
  {
    id: 'p95',
    header: copy.columns.p95,
    align: 'right',
    hideBelow: 'xl',
    cell: (row) =>
      row.throughput?.p95Ms == null
        ? vi.analytics.none
        : `${formatMetric(row.throughput.p95Ms)} ${vi.analytics.milliseconds}`,
  },
];

const deadLetterColumns: DataColumn<DeadLetterEntryDto>[] = [
  { id: 'time', header: copy.deadLetterColumns.time, cell: (entry) => formatTime(entry.at) },
  { id: 'group', header: copy.deadLetterColumns.group, cell: (entry) => entry.group ?? vi.analytics.none },
  {
    id: 'type',
    header: copy.deadLetterColumns.type,
    hideBelow: 'sm',
    cell: (entry) => <code className={styles.mono}>{entry.type ?? vi.analytics.none}</code>,
  },
  {
    id: 'reason',
    header: copy.deadLetterColumns.reason,
    hideBelow: 'md',
    cell: (entry) => entry.reason ?? vi.analytics.none,
  },
];

export function PipelineHealthPanel({ query }: { query: ReturnType<typeof usePipelineHealth> }) {
  const health = query.isError ? undefined : query.data;
  // Số đã xử lý theo group (Prometheus) gắn vào từng dòng group trên stream.
  const throughputByGroup = new Map(health?.throughput.map((entry) => [entry.group, entry]) ?? []);
  const rows: GroupRow[] =
    health?.groups.map((group) => ({ ...group, throughput: throughputByGroup.get(group.group) })) ?? [];
  const totalLag = health?.groups.reduce((sum, group) => sum + (group.lag ?? 0), 0);
  const stalledCount = health?.groups.filter((group) => group.status === 'stalled').length;

  return (
    <div className="space-y-4">
      <AdminApiError error={query.error} retry={() => void query.refetch()} />
      {query.isPending && <LoadingState />}
      <MetricStrip
        label={copy.title}
        items={[
          {
            id: 'overall',
            label: copy.overall,
            value: health ? statusLabel(health.status) : undefined,
            hint: health ? `${copy.readAt} ${formatTime(health.readAt)}` : undefined,
          },
          { id: 'stalled', label: copy.stalledGroups, value: stalledCount, isUrgent: true },
          { id: 'lag', label: copy.totalLag, value: totalLag },
          {
            id: 'deadLetter',
            label: copy.deadLetter,
            value: health?.deadLetter.length,
            hint: copy.deadLetterHint,
            isUrgent: true,
          },
        ]}
      />
      <Panel title={copy.title} description={copy.help}>
        <DataTable
          label={copy.title}
          columns={groupColumns}
          rows={rows}
          getRowId={(row) => `${row.stream}:${row.group}`}
          empty={<EmptyState title={copy.noGroups} />}
        />
        <p className="border-t border-border px-4 py-2 text-xs text-text-muted">{copy.throughputNote}</p>
      </Panel>
      <Panel title={copy.deadLetterTitle}>
        <DataTable
          label={copy.deadLetterTitle}
          columns={deadLetterColumns}
          rows={health?.deadLetter.recent ?? []}
          getRowId={(entry) => entry.id}
          empty={<EmptyState title={copy.deadLetterEmpty} />}
        />
      </Panel>
    </div>
  );
}
