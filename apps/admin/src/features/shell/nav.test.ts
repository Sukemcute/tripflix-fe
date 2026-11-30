import { describe, expect, it } from 'vitest';
import { adminNav, canAccessNavItem, findNavItem, getVisibleNavGroups } from './nav';

const routesFor = (role: string, modules?: readonly string[]) =>
  getVisibleNavGroups(role, modules)
    .flatMap((group) => group.items)
    .map((item) => item.href);

describe('menu admin', () => {
  it('superadmin thấy đủ 17 route, có trang email cập nhật, phễu đặt chỗ và xuất báo cáo, không trùng', () => {
    const routes = routesFor('superadmin');
    expect(routes).toContain('/email-updates');
    expect(routes).toHaveLength(17);
    expect(new Set(routes).size).toBe(routes.length);
    expect(routes).toContain('/booking-funnel');
    expect(routes).toContain('/exports');
  });

  it('moderator chỉ thấy tổng quan và module được cấp', () => {
    expect(routesFor('moderator', ['/moderation', '/search-jobs'])).toEqual([
      '/',
      '/moderation',
      '/search-jobs',
    ]);
    expect(routesFor('moderator', [])).toEqual(['/']);
    expect(routesFor('moderator', ['/staff'])).toEqual(['/']);
  });

  it('vai trò khác không thấy trang nào', () => {
    expect(routesFor('member')).toEqual([]);
    expect(canAccessNavItem(undefined, adminNav[0]!)).toBe(false);
  });

  it('mỗi mục có icon riêng', () => {
    const icons = adminNav.map((item) => item.icon);
    expect(new Set(icons).size).toBe(icons.length);
  });

  it('tìm mục theo nhãn và bỏ nhóm rỗng', () => {
    expect(findNavItem('admin.staff')?.href).toBe('/staff');
    const labels = getVisibleNavGroups('moderator').map((group) => group.id);
    expect(labels).not.toContain('commerce');
    expect(labels).not.toContain('people');
  });
});
