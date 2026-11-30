'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { bookingFunnelControllerOverview } from '@tripflix/api-client/core-api/analytics/analytics';
import type { FunnelPostDto } from '@tripflix/api-client/core-api/model/index';
import { vi } from '@tripflix/i18n';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AdminButton } from '@/ui/button';
import { DataTable, type DataColumn } from '@/ui/data-table';
import { FilterToolbar, SelectField } from '@/ui/filter-toolbar';
import { RefreshIcon } from '@/ui/icons';
import { MetricStrip } from '@/ui/metric-strip';
import { EmptyState, LoadingState } from '@/ui/states';
import { readEnumParam } from '@/ui/url-params';
import { useUrlParams } from '@/ui/use-url-params';
import { formatBucketLabel } from '../ai-usage/ai-usage-format';
import { ExportThisButton } from '../report-exports/report-exports-workspace';
import { AdminApiError } from '../shell/api-state';
import { Panel } from '../shell/operations-ui';
import { userActivityRange } from '../user-activity/user-activity-format';
import {
  BOOKING_FUNNEL_RANGES,
  fillFunnelDays,
  formatRate,
  formatVnd,
  funnelBarWidths,
  type BookingFunnelRangeDays,
} from './booking-funnel-format';

const copy = vi.bookingFunnel;
const REFRESH_MS = 30_000;
const count = new Intl.NumberFormat('vi-VN');
const axisProps = { fontSize: 10, stroke: 'var(--color-text-muted)', tickLine: false } as const;
const RANGE_PARAMS = BOOKING_FUNNEL_RANGES.map(String);
const DEFAULT_RANGE = '7';
const BAR_COLORS = ['bg-navy', 'bg-teal', 'bg-teal-ink'] as const;

const postColumns: DataColumn<FunnelPostDto>[] = [
  {
    id: 'post',
    header: copy.columns.post,
    cell: (post) => (
      <span className="block min-w-0">
        <span className="block truncate">{post.title ?? copy.hiddenPost}</span>
        <code className="block truncate font-mono text-xs text-text-muted">{post.postId}</code>
      </span>
    ),
  },
  {
    id: 'views',
    header: copy.columns.views,
    align: 'right',
    hideBelow: 'sm',
    cell: (post) => count.format(post.views),
  },
  { id: 'clicks', header: copy.columns.clicks, align: 'right', cell: (post) => count.format(post.clicks) },
  { id: 'orders', header: copy.columns.orders, align: 'right', cell: (post) => count.format(post.orders) },
  {
    id: 'revenue',
    header: copy.columns.revenue,
    align: 'right',
    hideBelow: 'md',
    cell: (post) => formatVnd(post.revenue),
  },
];

/** Phễu Reels → bấm Đặt → đơn đã trả (TF122). Chỉ superadmin; API tự chặn người khác. */
export function BookingFunnelWorkspace() {
  const { params, update } = useUrlParams();
  const days = Number(
    readEnumParam(params.get('days'), RANGE_PARAMS, DEFAULT_RANGE),
  ) as BookingFunnelRangeDays;
  const [openedAt] = useState(() => Date.now());
  const range = userActivityRange(days, openedAt);
  const funnel = useQuery({
    queryKey: ['admin', 'booking-funnel', range],
    queryFn: async ({ signal }) => (await bookingFunnelControllerOverview(range, { signal })).data,
    refetchInterval: REFRESH_MS,
    placeholderData: keepPreviousData,
    retry: false,
  });
  const data = funnel.isError ? undefined : funnel.data;
  const totals = data?.totals;
  const stages = totals
    ? [
        { id: 'views', label: copy.stages.views, hint: copy.stages.viewsHint, stage: totals.views },
        { id: 'clicks', label: copy.stages.clicks, hint: copy.stages.clicksHint, stage: totals.clicks },
        { id: 'orders', label: copy.stages.orders, hint: copy.stages.ordersHint, stage: totals.orders },
      ]
    : [];
  const widths = funnelBarWidths(stages.map((s) => s.stage.people));
  const stepRates = [data?.rates.viewToClick, data?.rates.clickToOrder];
  const chart = data
    ? fillFunnelDays(data.daily, range.from, range.to).map((day) => ({
        ...day,
        label: formatBucketLabel(`${day.date}T00:00:00+07:00`, 'day'),
      }))
    : [];

  return (
    <div className="space-y-4">
      <FilterToolbar
        summary={copy.note}
        actions={
          <>
            <ExportThisButton kind="booking_funnel" range={range} />
            <AdminButton onClick={() => void funnel.refetch()} disabled={funnel.isFetching}>
              <RefreshIcon width={14} height={14} />
              {copy.refresh}
            </AdminButton>
          </>
        }
      >
        <SelectField
          label={copy.range}
          value={String(days)}
          options={RANGE_PARAMS.map((value) => ({
            value,
            label: copy.ranges[value as keyof typeof copy.ranges],
          }))}
          onChange={(value) => update({ days: value === DEFAULT_RANGE ? null : value })}
        />
      </FilterToolbar>
      <AdminApiError error={funnel.error} retry={() => void funnel.refetch()} />
      <MetricStrip
        label={copy.title}
        items={[
          {
            id: 'overall',
            label: copy.overall,
            value: data ? formatRate(data.rates.viewToOrder) : undefined,
          },
          {
            id: 'revenue',
            label: copy.revenue,
            value: totals ? formatVnd(totals.revenue) : undefined,
            hint: copy.revenueHint,
          },
          { id: 'posts', label: copy.postsWithClicks, value: totals?.postsWithClicks },
        ]}
      />
      <Panel title={copy.title}>
        {funnel.isPending ? (
          <LoadingState />
        ) : (
          <ol className="space-y-1 p-4" aria-label={copy.title}>
            {stages.map((step, index) => (
              <li key={step.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-[13px]">
                  <span>
                    <strong className="font-semibold">{step.label}</strong>
                    <span className="ml-2 text-xs text-text-muted">{step.hint}</span>
                  </span>
                  <span className="tabular-nums">
                    <strong className="font-semibold">{count.format(step.stage.people)}</strong> {copy.people}{' '}
                    · {count.format(step.stage.events)} {copy.events}
                  </span>
                </div>
                <div className="mt-1 h-6 w-full rounded-adm bg-surface-muted">
                  <div
                    className={`h-6 rounded-adm ${BAR_COLORS[index]}`}
                    style={{ width: `${widths[index] ?? 0}%` }}
                  />
                </div>
                {index < stepRates.length && (
                  <p className="py-1 pl-2 text-xs text-text-muted">
                    ↓ <strong className="font-semibold text-ink">{formatRate(stepRates[index])}</strong>{' '}
                    {copy.conversion}
                  </p>
                )}
              </li>
            ))}
          </ol>
        )}
      </Panel>
      <Panel title={copy.chart} description={copy.chartHint}>
        {funnel.isPending ? (
          <LoadingState />
        ) : (data?.daily.length ?? 0) === 0 ? (
          <EmptyState title={copy.chartEmpty} />
        ) : (
          <div className="h-64 w-full p-4" aria-label={copy.chart}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} margin={{ left: -8, right: 8 }}>
                <CartesianGrid vertical={false} stroke="var(--color-border)" />
                <XAxis dataKey="label" {...axisProps} />
                <YAxis {...axisProps} axisLine={false} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: 'var(--color-surface)' }}
                  formatter={(value) => count.format(Number(value))}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar
                  dataKey="clicks"
                  name={copy.series.clicks}
                  fill="var(--color-teal)"
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="orders"
                  name={copy.series.orders}
                  fill="var(--color-teal-ink)"
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Panel>
      <Panel title={copy.topPosts} description={copy.topPostsHint}>
        <DataTable
          label={copy.topPosts}
          columns={postColumns}
          rows={data?.topPosts ?? []}
          getRowId={(post) => post.postId}
          isLoading={funnel.isPending}
          empty={<EmptyState title={copy.topPostsEmpty} />}
        />
      </Panel>
    </div>
  );
}
