import RouteGuard from "@/components/auth/RouteGuard";
import AdminShell from "@/components/layout/AdminShell";
import SystemMonitoringContent from "@/components/admin/SystemMonitoringContent";

export const metadata = {
  title: "System Monitoring | Admin",
  description:
    "Monitor API health, database connectivity, server metrics, and system errors.",
};

export default function SystemMonitoringPage() {
  return (
    <RouteGuard allowedRoles={["admin"]}>
      <AdminShell>
        <SystemMonitoringContent />
      </AdminShell>
    </RouteGuard>
  );
}
