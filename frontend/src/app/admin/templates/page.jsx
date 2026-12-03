
import RouteGuard from "@/components/auth/RouteGuard";
import AdminShell from "@/components/layout/AdminShell";
import AdminTemplatesContent from "@/components/admin/AdminTemplatesContent";

export const metadata = {
    title: "Prompt Templates | Admin",
    description: "Create and manage reusable prompt templates.",
};

export default function AdminTemplatesPage() {
    return (
        <RouteGuard allowedRoles={["admin"]}>
            <AdminShell>
                <AdminTemplatesContent />
            </AdminShell>
        </RouteGuard>
    );
}
