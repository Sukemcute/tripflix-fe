import { HttpError } from '@tripflix/api-client';
import { vi as copy } from '@tripflix/i18n';
import { describe, expect, it } from 'vitest';
import {
  EXPORT_DATA_KINDS,
  exportPeriodRange,
  exportProgressLabel,
  exportRequestErrorMessage,
  exportStatusLabel,
  exportTitle,
  formatBytes,
  isExportActive,
  readExportRequestError,
} from './report-exports-format';

// 10:00 sáng 30/11/2026 giờ Việt Nam.
const now = Date.parse('2026-11-30T03:00:00Z');

describe('xuất báo cáo (TF123)', () => {
  it('khoảng ngày theo giờ Việt Nam, tháng trước là trọn tháng 10', () => {
    expect(exportPeriodRange('last7', now)).toEqual({ from: '2026-11-24', to: '2026-11-30' });
    expect(exportPeriodRange('prevMonth', now)).toEqual({ from: '2026-10-01', to: '2026-10-31' });
    // 00:30 ngày 1/12 giờ Việt Nam (vẫn là 30/11 theo UTC): tháng trước là tháng 11.
    expect(exportPeriodRange('prevMonth', Date.parse('2026-11-30T17:30:00Z'))).toEqual({
      from: '2026-11-01',
      to: '2026-11-30',
    });
  });

  it('trạng thái: đang chờ sau lần lỗi thì báo đang thử lại', () => {
    expect(exportStatusLabel({ status: 'queued', attempts: 0 })).toBe('Đang chờ');
    expect(exportStatusLabel({ status: 'queued', attempts: 1 })).toBe('Đang thử lại (lần 2)');
    expect(isExportActive({ status: 'running' })).toBe(true);
    expect(isExportActive({ status: 'succeeded' })).toBe(false);
  });

  it('tiến độ và dung lượng', () => {
    expect(exportProgressLabel({ status: 'running', progressRows: 5000, expectedRows: 20000, rowCount: null })).toBe(
      '5.000 / 20.000 dòng',
    );
    expect(exportProgressLabel({ status: 'succeeded', progressRows: 12, expectedRows: null, rowCount: 12 })).toBe('12 dòng');
    expect(formatBytes(null)).toBe('—');
    expect(formatBytes(2048)).toBe('2 KB');
    expect(formatBytes(3 * 1024 * 1024)).toBe('3 MB');
  });

  it('tiêu đề file theo loại và kỳ', () => {
    expect(exportTitle({ kind: 'booking_funnel', params: { from: '2026-11-01', to: '2026-11-30', rows: null } })).toBe(
      'Phễu đặt chỗ từ Reels (từng sự kiện) · 2026-11-01 → 2026-11-30',
    );
    expect(exportTitle({ kind: 'user_activity_summary', params: { from: '2026-11-01', to: '2026-11-30', rows: null } })).toBe(
      'Hành vi người dùng (tổng hợp theo người) · 2026-11-01 → 2026-11-30',
    );
  });

  it('mỗi loại báo cáo chọn được đều có nhãn tiếng Việt, cả bản tổng hợp', () => {
    for (const kind of EXPORT_DATA_KINDS) expect(copy.reportExports.kinds[kind]).toBeTruthy();
    expect(EXPORT_DATA_KINDS).toEqual(expect.arrayContaining(['booking_funnel_summary', 'user_activity_summary', 'ai_usage_summary']));
  });

  it('đọc 503, 429 kèm số giây chờ; 400; lỗi khác để màn hình báo chung', () => {
    expect(readExportRequestError(new HttpError(503, { retryAfterSeconds: 45 }))).toEqual({
      kind: 'busy',
      retryAfterSeconds: 45,
    });
    expect(readExportRequestError(new HttpError(429, {}))).toEqual({ kind: 'userLimit', retryAfterSeconds: 30 });
    expect(exportRequestErrorMessage(new HttpError(503, { retryAfterSeconds: 45 }))).toContain('45 giây');
    expect(exportRequestErrorMessage(new HttpError(400, {}))).toContain('Kiểm tra lại');
    expect(exportRequestErrorMessage(new HttpError(500, {}))).toBeNull();
  });
});
