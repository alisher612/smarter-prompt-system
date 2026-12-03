import RouteGuard from "@/components/auth/RouteGuard";
import AdminShell from "@/components/layout/AdminShell";
import AdminAnalyticsContent from "@/components/admin/analytics/AdminAnalyticsContent";

export const metadata = {
  title: "Platform Analytics | Admin",
  description:
    "Monitor user growth, prompt activity, and template performance.",
};

export default function AdminAnalyticsPage() {
  return (
    <RouteGuard allowedRoles={["admin"]}>
      <AdminShell>
        <AdminAnalyticsContent />
      </AdminShell>
    </RouteGuard>
  );
}