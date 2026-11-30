const DAY_MS = 86_400_000;

export const BOOKING_FUNNEL_RANGES = [7, 30, 90] as const;
export type BookingFunnelRangeDays = (typeof BOOKING_FUNNEL_RANGES)[number];

export interface FunnelDay {
  date: string;
  views: number;
  clicks: number;
  orders: number;
}

/** API chỉ trả ngày có số liệu; điền 0 cho ngày trống. `from`, `to` dạng YYYY-MM-DD, gồm cả hai đầu. */
export function fillFunnelDays(daily: readonly FunnelDay[], from: string, to: string): FunnelDay[] {
  const byDate = new Map(daily.map((day) => [day.date, day]));
  const days: FunnelDay[] = [];
  for (let at = Date.parse(`${from}T00:00:00Z`); at <= Date.parse(`${to}T00:00:00Z`); at += DAY_MS) {
    const date = new Date(at).toISOString().slice(0, 10);
    days.push(byDate.get(date) ?? { date, views: 0, clicks: 0, orders: 0 });
  }
  return days;
}

const percent = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 1 });

/** Tỉ lệ 0..1 thành chuỗi phần trăm; null thì "—". */
export function formatRate(rate: number | null | undefined): string {
  return rate == null ? '—' : percent.format(rate);
}

const money = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0,
});

export function formatVnd(amount: number): string {
  return money.format(amount);
}

/**
 * Độ rộng thanh của mỗi bước so với bước đầu (theo số người), tối thiểu 2% để bước có người vẫn thấy được.
 * Bước đầu không có ai thì mọi thanh bằng 0.
 */
export function funnelBarWidths(people: readonly number[]): number[] {
  const first = people[0] ?? 0;
  if (first <= 0) return people.map(() => 0);
  return people.map((value) => (value <= 0 ? 0 : Math.max(2, Math.min(100, (value / first) * 100))));
}
