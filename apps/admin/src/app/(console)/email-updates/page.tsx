import { AdminPage } from '@/features/shell/admin-page';
import { EmailUpdatesWorkspace } from '@/features/email-updates/email-updates-workspace';

export default function EmailUpdatesPage() {
  return (
    <AdminPage label="emailUpdates.title">
      <EmailUpdatesWorkspace />
    </AdminPage>
  );
}
