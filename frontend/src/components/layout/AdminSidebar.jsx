
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  FileText,
  ChartNoAxesCombined,
  Activity,
  Settings,
  ShieldCheck,
  X,
  Command,
  LockKeyhole,
} from "lucide-react";
import { toast } from "sonner";

const navigation = [
  {
    label: "Overview",
    items: [
      {
        name: "Dashboard",
        href: "/admin",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: "Platform Management",
    items: [
      { name: "Users", href: "/admin/users", icon: Users },
      { name: "Prompt Templates", href: "/admin/templates", icon: FileText },
      {
        name: "Analytics",
        href: "/admin/analytics",
        icon: ChartNoAxesCombined,
      },
    ],
  },
  {
    label: "System",
    items: [
      { name: "System Monitoring", href: "/admin/system", icon: Activity },
      { name: "Settings", href: "/admin/settings", icon: Settings },
    ],
  },
];

export default function AdminSidebar({ mobileOpen, onClose }) {
  const pathname = usePathname();

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation overlay"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col border-r border-border bg-surface transition-transform duration-300 lg:sticky lg:top-0 lg:z-30 lg:h-screen lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[76px] items-center justify-between border-b border-border px-6">
          <Link
            href="/admin"
            onClick={onClose}
            className="flex items-center gap-3"
          >
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-white shadow-lg shadow-primary/20">
              <Command size={21} />
            </div>

            <div>
              <h1 className="font-display text-base font-bold tracking-tight">
                Smarter<span className="text-primary">Prompt</span>
              </h1>

              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted">
                Admin Console
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-2 text-muted hover:bg-hover hover:text-foreground lg:hidden"
          >
            <X size={19} />
          </button>
        </div>

        <nav className="flex-1 space-y-7 overflow-y-auto px-4 py-6">
          {navigation.map((group) => (
            <div key={group.label} className="space-y-2">
              <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                {group.label}
              </p>

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;

                  if (item.href) {
                    const isActive = pathname === item.href;

                    return (
                      <Link
                        key={item.name}
                        href={item.href}
                        onClick={onClose}
                        aria-current={isActive ? "page" : undefined}
                        className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors ${
                          isActive
                            ? "bg-primary/10 text-primary-soft"
                            : "text-secondary hover:bg-hover hover:text-foreground"
                        }`}
                      >
                        <Icon
                          size={18}
                          className={
                            isActive
                              ? "text-primary"
                              : "text-muted group-hover:text-foreground"
                          }
                        />

                        <span>{item.name}</span>

                        {isActive && (
                          <span className="ml-auto h-5 w-1 rounded-full bg-primary" />
                        )}
                      </Link>
                    );
                  }

                  return (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() =>
                        toast.info(
                          `${item.name} will be available in an upcoming phase.`
                        )
                      }
                      className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium text-secondary transition-colors hover:bg-hover hover:text-foreground"
                    >
                      <Icon
                        size={18}
                        className="text-muted group-hover:text-foreground"
                      />

                      <span className="flex-1">{item.name}</span>

                      <LockKeyhole size={13} className="text-muted" />
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-border p-4">
          <div className="rounded-xl border border-primary/15 bg-primary/5 p-3">
            <div className="flex items-center gap-2">
              <ShieldCheck size={17} className="text-primary" />

              <span className="text-xs font-semibold">
                Administrator access
              </span>
            </div>

            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
              Manage your platform from one centralized workspace.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
