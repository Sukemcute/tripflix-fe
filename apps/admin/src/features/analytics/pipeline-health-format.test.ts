import { describe, expect, it } from 'vitest';
import { formatAgo, pipelineTone, shortStream } from './pipeline-health-format';

describe('sức khoẻ dây chuyền (TF122)', () => {
  it('nhóm đứng tô đỏ, chậm tô vàng, trạng thái lạ để trung tính', () => {
    expect(pipelineTone('stalled')).toBe('danger');
    expect(pipelineTone('lagging')).toBe('warning');
    expect(pipelineTone('ok')).toBe('success');
    expect(pipelineTone('unknown')).toBe('neutral');
  });

  it('thời gian ngắn gọn theo đơn vị lớn nhất hợp lý', () => {
    expect(formatAgo(4_400)).toBe('4 giây');
    expect(formatAgo(12 * 60_000)).toBe('12 phút');
    expect(formatAgo(3 * 3_600_000)).toBe('3 giờ');
    expect(formatAgo(3 * 86_400_000)).toBe('3 ngày');
  });

  it('bỏ tiền tố stream', () => {
    expect(shortStream('stream:core.content')).toBe('core.content');
  });
});
