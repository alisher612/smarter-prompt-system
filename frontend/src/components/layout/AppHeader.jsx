"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  ShieldCheck,
  LogOut,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/context/AuthContext";
import ThemeToggle from "@/components/ui/ThemeToggle";
import GlobalSearch from "@/components/layout/GlobalSearch";

const pageTitles = {
  "/": {
    title: "Dashboard",
    description: "Your AI prompt workspace at a glance.",
  },
  "/builder": {
    title: "Prompt Builder",
    description: "Turn your ideas into structured AI prompts.",
  },
  "/optimizer": {
    title: "Prompt Optimizer",
    description: "Improve your prompts with AI assistance.",
  },
  "/comparison": {
    title: "Prompt Comparison",
    description: "Compare prompt quality and performance.",
  },
  "/templates": {
    title: "Prompt Templates",
    description: "Explore reusable prompt templates.",
  },
  "/library": {
    title: "Prompt Library",
    description: "Manage your saved prompts.",
  },
  "/collections": {
    title: "Collections",
    description: "Organize prompts into collections.",
  },
  "/help": {
    title: "Help & Support",
    description:
      "Find answers and get help using Smarter Prompt System.",
  },
};

export default function AppHeader({ onMenuClick }) {
  const pathname = usePathname();
  const router = useRouter();

  const { user, logout } = useAuth();

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const currentPage = pageTitles[pathname] || {
    title: "Smarter Prompt System",
    description: "Your AI prompt workspace.",
  };

  const initials =
    user?.name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "US";

  const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      await logout();

      toast.success("Logged out successfully.");

      router.replace("/login");
      router.refresh();
    } catch (error) {
      toast.error(
        error.message || "Unable to log out. Please try again."
      );

      setIsLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-20 flex min-h-[76px] items-center justify-between gap-4 border-b border-border bg-background/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      {/* Page Information */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-secondary transition-colors hover:bg-hover hover:text-foreground lg:hidden"
        >
          <Menu size={19} />
        </button>

        <div className="min-w-0">
          <h2 className="truncate font-display text-base font-semibold text-foreground sm:text-lg">
            {currentPage.title}
          </h2>

          <p className="hidden truncate text-xs text-muted sm:block">
            {currentPage.description}
          </p>
        </div>
      </div>

      {/* Header Actions */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <GlobalSearch />

        <ThemeToggle />

        {/* Security Indicator */}
        <div
          role="img"
          aria-label="Protected user workspace"
          title="Protected user workspace"
          className="flex size-10 items-center justify-center rounded-xl border border-success/20 bg-success/5 text-success"
        >
          <ShieldCheck size={18} />
        </div>

        {/* User Profile */}
        <div
          title={user?.name || "User"}
          aria-label={`Logged in as ${user?.name || "User"}`}
          className="flex size-10 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 font-display text-xs font-bold text-primary-soft"
        >
          {initials}
        </div>

        {/* Logout */}
        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          aria-label="Log out"
          title={isLoggingOut ? "Logging out..." : "Log out"}
          className="flex size-10 items-center justify-center rounded-xl border border-border bg-surface text-secondary transition-colors hover:border-error/30 hover:bg-error/10 hover:text-error disabled:cursor-not-allowed disabled:opacity-50"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}