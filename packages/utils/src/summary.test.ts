import { describe, expect, it } from 'vitest';
import { parseSummarySections } from './index';

describe('parseSummarySections', () => {
  it('tách Khen, Chê thành từng ý', () => {
    expect(
      parseSummarySections(
        'Khen: cảnh quan đẹp; nhân viên nhiệt tình; phòng ốc đẹp. Chê: cuối tuần đông, chờ lâu; giá vé, đồ ăn hơi mắc; đồ ăn bình thường, đắt.',
      ),
    ).toEqual([
      { kind: 'pros', items: ['Cảnh quan đẹp', 'Nhân viên nhiệt tình', 'Phòng ốc đẹp'] },
      { kind: 'cons', items: ['Cuối tuần đông, chờ lâu', 'Giá vé, đồ ăn hơi mắc', 'Đồ ăn bình thường, đắt'] },
    ]);
  });

  it('có mục Khác video và chỉ một mục', () => {
    expect(parseSummarySections('Chê: nước đục. Khác video: biển không trong như video.')).toEqual([
      { kind: 'cons', items: ['Nước đục'] },
      { kind: 'gaps', items: ['Biển không trong như video'] },
    ]);
  });

  it('bỏ ý rỗng và mục rỗng', () => {
    expect(parseSummarySections('Khen: đẹp;; ;. Chê: ')).toEqual([{ kind: 'pros', items: ['Đẹp'] }]);
  });

  it('chuỗi không có nhãn thì giữ nguyên một đoạn', () => {
    expect(parseSummarySections('  Mọi người thấy chỗ này đáng đi.  ')).toEqual([
      { kind: null, items: ['Mọi người thấy chỗ này đáng đi.'] },
    ]);
    expect(parseSummarySections('   ')).toEqual([]);
  });

  it('giữ đoạn mở đầu trước nhãn đầu tiên', () => {
    expect(parseSummarySections('Bài đông người xem. Khen: đẹp.')).toEqual([
      { kind: null, items: ['Bài đông người xem.'] },
      { kind: 'pros', items: ['Đẹp'] },
    ]);
  });
});
