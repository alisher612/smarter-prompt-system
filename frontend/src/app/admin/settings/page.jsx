import RouteGuard from "@/components/auth/RouteGuard";
import AdminShell from "@/components/layout/AdminShell";
import AdminSettingsContent from "@/components/admin/AdminSettingsContent";

export const metadata = {
  title: "System Settings | Admin",
  description: "Configure Smarter Prompt System platform settings.",
};

export default function AdminSettingsPage() {
  return (
    <RouteGuard allowedRoles={["admin"]}>
      <AdminShell>
        <AdminSettingsContent />
      </AdminShell>
    </RouteGuard>
  );
}
