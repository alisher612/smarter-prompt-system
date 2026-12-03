
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Sparkles,
  WandSparkles,
  GitCompareArrows,
  BookOpen,
  Library,
  FolderKanban,
  HelpCircle,
  X,
  Command,
} from "lucide-react";

const navigation = [
  {
    label: "Workspace",
    items: [
      {
        name: "Dashboard",
        href: "/",
        icon: LayoutDashboard,
      },
      {
        name: "Prompt Builder",
        href: "/builder",
        icon: Sparkles,
      },
      {
        name: "Prompt Optimizer",
        href: "/optimizer",
        icon: WandSparkles,
      },
      {
        name: "Compare Prompts",
        href: "/comparison",
        icon: GitCompareArrows,
      },
    ],
  },
  {
    label: "Manage",
    items: [
      {
        name: "Templates",
        href: "/templates",
        icon: BookOpen,
      },
      {
        name: "Prompt Library",
        href: "/library",
        icon: Library,
      },
      {
        name: "Collections",
        href: "/collections",
        icon: FolderKanban,
      },
    ],
  },
];

export default function Sidebar({ mobileOpen, onClose }) {
  const pathname = usePathname();

  const isHelpActive = pathname === "/help";

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col border-r border-border bg-surface transition-transform duration-300 lg:sticky lg:top-0 lg:z-30 lg:h-screen lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="flex h-[76px] items-center justify-between border-b border-border px-6">
          <Link
            href="/"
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
                AI Workspace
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

        {/* Navigation */}
        <nav className="flex-1 space-y-7 overflow-y-auto px-4 py-6">
          {navigation.map((group) => (
            <div key={group.label} className="space-y-2">
              <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                {group.label}
              </p>

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;

                  const isActive =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname === item.href ||
                        pathname.startsWith(`${item.href}/`);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onClose}
                      aria-current={isActive ? "page" : undefined}
                      className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors duration-200 ${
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
                            : "text-muted transition-colors group-hover:text-foreground"
                        }
                      />

                      <span>{item.name}</span>

                      {isActive && (
                        <span className="ml-auto h-5 w-1 rounded-full bg-primary" />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom navigation */}
        <div className="space-y-1 border-t border-border p-4">
          <Link
            href="/help"
            onClick={onClose}
            aria-current={isHelpActive ? "page" : undefined}
            className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors ${
              isHelpActive
                ? "bg-primary/10 text-primary-soft"
                : "text-secondary hover:bg-hover hover:text-foreground"
            }`}
          >
            <HelpCircle
              size={18}
              className={
                isHelpActive
                  ? "text-primary"
                  : "text-muted transition-colors group-hover:text-foreground"
              }
            />

            <span>Help & Support</span>

            {isHelpActive && (
              <span className="ml-auto h-5 w-1 rounded-full bg-primary" />
            )}
          </Link>

          <div className="mt-4 rounded-xl border border-border bg-elevated p-3">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-primary" />
              <span className="text-xs font-semibold text-foreground">
                Smarter prompting
              </span>
            </div>

            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
              Create better prompts. Get better AI results.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
