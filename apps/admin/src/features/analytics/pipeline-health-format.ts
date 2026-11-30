import type { StatusTone } from '@/ui/status-badge';

export type PipelineStatus = 'ok' | 'lagging' | 'stalled' | 'idle';

const TONES: Record<PipelineStatus, StatusTone> = {
  ok: 'success',
  lagging: 'warning',
  stalled: 'danger',
  idle: 'neutral',
};

export function isPipelineStatus(value: string): value is PipelineStatus {
  return value in TONES;
}

/** Trạng thái lạ (API mới hơn FE) hiện như "không chạy" thay vì báo lỗi. */
export function pipelineTone(status: string): StatusTone {
  return isPipelineStatus(status) ? TONES[status] : 'neutral';
}

/** Khoảng thời gian ngắn gọn: "45 giây", "12 phút", "3 giờ", "2 ngày". */
export function formatAgo(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) return `${seconds} giây`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} phút`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} giờ`;
  return `${Math.round(hours / 24)} ngày`;
}

/** Bỏ tiền tố "stream:" cho gọn bảng. */
export function shortStream(stream: string): string {
  return stream.replace(/^stream:/, '');
}
