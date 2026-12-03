"use client";

import { useRouter } from "next/navigation";
import {
  Menu,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/context/AuthContext";
import ThemeToggle from "@/components/ui/ThemeToggle";

export default function AdminHeader({ onMenuClick }) {
  const router = useRouter();
  const { user, logout } = useAuth();

  const initials = user?.name
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "AD";

  const handleLogout = async () => {
    try {
      await logout();

      toast.success("Logged out successfully.");

      router.replace("/login");
    } catch (error) {
      toast.error(
        error.message || "Unable to log out. Please try again."
      );
    }
  };

  return (
    <header className="sticky top-0 z-20 flex min-h-[76px] items-center justify-between gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open admin navigation"
          className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-secondary transition-colors hover:bg-hover hover:text-foreground lg:hidden"
        >
          <Menu size={19} />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate font-display text-base font-semibold sm:text-lg">
              Admin Dashboard
            </h2>

            <span className="hidden rounded-md border border-primary/20 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary-soft sm:inline-flex">
              ADMIN
            </span>
          </div>

          <p className="hidden truncate text-xs text-muted sm:block">
            Manage and monitor your platform.
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <ThemeToggle />

        {/* Static admin security indicator */}
        <div
          role="img"
          aria-label="Protected admin workspace"
          title="Protected admin workspace"
          className="flex size-10 items-center justify-center rounded-xl border border-success/20 bg-success/5 text-success"
        >
          <ShieldCheck size={18} />
        </div>

        {/* Administrator profile */}
        <div className="hidden items-center gap-2 border-l border-border pl-3 sm:flex">
          <div className="flex size-9 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 font-display text-xs font-bold text-primary-soft">
            {initials}
          </div>

          <div className="hidden max-w-32 lg:block">
            <p className="truncate text-xs font-semibold">
              {user?.name || "Administrator"}
            </p>

            <p className="text-[10px] text-muted">
              Administrator
            </p>
          </div>
        </div>

        {/* Logout */}
        <button
          type="button"
          onClick={handleLogout}
          aria-label="Log out"
          title="Log out"
          className="flex size-10 items-center justify-center rounded-xl border border-border bg-surface text-secondary transition-colors hover:border-error/30 hover:bg-error/10 hover:text-error"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}