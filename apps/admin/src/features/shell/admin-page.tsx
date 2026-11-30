'use client';
import { t, vi, type MessageKey } from '@tripflix/i18n';
import { useContext, type ReactNode } from 'react';
import { PageHeader } from '@/ui/page-header';
import { findNavItem } from './nav';
import { AdminModulesContext } from './module-access';

/**
 * Khung của một trang: kiểm quyền theo menu, vẽ tiêu đề trang, rồi mới dựng nội dung.
 * Không đủ quyền thì nội dung không được dựng (không gọi API).
 */
export function AdminPage({
  label,
  actions,
  children,
}: {
  label: MessageKey;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const modules = useContext(AdminModulesContext);
  const item = findNavItem(label);
  const isAllowed = !!item && modules.includes(item.href);
  return (
    <>
      <PageHeader
        title={label === 'admin.overview' ? vi.adminOperations.overviewTitle : t(label)}
        description={isAllowed ? item?.description : undefined}
        actions={isAllowed ? actions : undefined}
      />
      <div className="ops-content mx-auto max-w-[1600px] space-y-6 px-6 py-6">
        {isAllowed ? children : <p role="alert">Bạn chưa được cấp quyền truy cập module này.</p>}
      </div>
    </>
  );
}
