
import RouteGuard from "@/components/auth/RouteGuard";
import AdminShell from "@/components/layout/AdminShell";
import AdminUsersContent from "@/components/admin/AdminUsersContent";

export const metadata = {
  title: "User Management | Admin",
  description: "Manage user accounts and platform access.",
};

export default function AdminUsersPage() {
  return (
    <RouteGuard allowedRoles={["admin"]}>
      <AdminShell>
        <AdminUsersContent />
      </AdminShell>
    </RouteGuard>
  );
}
