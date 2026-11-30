import { AdminPage } from '@/features/shell/admin-page';
import { BookingFunnelWorkspace } from '@/features/booking-funnel/booking-funnel-workspace';

export default function BookingFunnelPage() {
  return (
    <AdminPage label="admin.bookingFunnel">
      <BookingFunnelWorkspace />
    </AdminPage>
  );
}
