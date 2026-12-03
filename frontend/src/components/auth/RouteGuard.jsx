
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";

import { useAuth } from "@/context/AuthContext";

const DEFAULT_ALLOWED_ROLES = ["user"];

export default function RouteGuard({
  children,
  allowedRoles = DEFAULT_ALLOWED_ROLES,
}) {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  const hasAccess =
    Boolean(user) && allowedRoles.includes(user.role);

  useEffect(() => {
    if (isLoading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    if (!allowedRoles.includes(user.role)) {
      router.replace(user.role === "admin" ? "/admin" : "/");
    }
  }, [user, isLoading, allowedRoles, router]);

  if (isLoading || !hasAccess) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <LoaderCircle className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }

  return children;
}
