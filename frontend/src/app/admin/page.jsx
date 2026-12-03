
import RouteGuard from "@/components/auth/RouteGuard";
import AdminShell from "@/components/layout/AdminShell";
import AdminDashboardContent from "@/components/admin/AdminDashboardContent";

export const metadata = {
  title: "Admin Dashboard",
  description: "Manage and monitor Smarter Prompt System.",
};

export default function AdminDashboardPage() {
  return (
    <RouteGuard allowedRoles={["admin"]}>
      <AdminShell>
        <AdminDashboardContent />
      </AdminShell>
    </RouteGuard>
  );
}
