import { describe, expect, it } from 'vitest';
import { fillFunnelDays, formatRate, formatVnd, funnelBarWidths } from './booking-funnel-format';

describe('phễu đặt chỗ (TF122)', () => {
  it('điền ngày trống bằng 0, giữ ngày có số liệu', () => {
    const days = fillFunnelDays(
      [{ date: '2026-11-29', views: 4, clicks: 2, orders: 1 }],
      '2026-11-28',
      '2026-11-30',
    );
    expect(days).toEqual([
      { date: '2026-11-28', views: 0, clicks: 0, orders: 0 },
      { date: '2026-11-29', views: 4, clicks: 2, orders: 1 },
      { date: '2026-11-30', views: 0, clicks: 0, orders: 0 },
    ]);
  });

  it('tỉ lệ theo phần trăm tiếng Việt, null thành gạch', () => {
    expect(formatRate(0.125)).toBe('12,5%');
    expect(formatRate(null)).toBe('—');
  });

  it('tiền VND không có số lẻ', () => {
    expect(formatVnd(2_400_000).replace(/\s/g, ' ')).toBe('2.400.000 ₫');
  });

  it('thanh phễu theo bước đầu, bước nhỏ vẫn thấy, bước 0 thì 0', () => {
    expect(funnelBarWidths([200, 50, 1])).toEqual([100, 25, 2]);
    expect(funnelBarWidths([10, 0, 0])).toEqual([100, 0, 0]);
    expect(funnelBarWidths([0, 0, 0])).toEqual([0, 0, 0]);
  });
});
