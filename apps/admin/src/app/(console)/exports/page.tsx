import { AdminPage } from '@/features/shell/admin-page';
import { ReportExportsWorkspace } from '@/features/report-exports/report-exports-workspace';

export default function ReportExportsPage() {
  return (
    <AdminPage label="admin.exports">
      <ReportExportsWorkspace />
    </AdminPage>
  );
}
