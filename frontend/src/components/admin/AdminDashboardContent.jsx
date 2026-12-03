
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  FileText,
  FolderOpen,
  RefreshCw,
  AlertCircle,
  ShieldCheck,
  ChartNoAxesCombined,
  ArrowUpRight,
  Server,
  LockKeyhole,
  LoaderCircle,
  Settings,
} from "lucide-react";

import { toast } from "sonner";

import adminApi from "@/lib/api/adminApi";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/Card";

const modules = [
  {
    title: "User Management",
    description: "View and manage registered platform users.",
    icon: Users,
    href: "/admin/users",
  },
  {
    title: "Template Management",
    description: "Create, update, and moderate prompt templates.",
    icon: FileText,
    href: "/admin/templates",
  },
  {
    title: "Platform Analytics",
    description: "Analyze platform usage and AI operations.",
    icon: ChartNoAxesCombined,
    href: "/admin/analytics",
  },
  {
    title: "System Monitoring",
    description: "Review system health and platform activity.",
    icon: Server,
    href: "/admin/system",
  },
  {
    title: "Platform Settings",
    description: "Configure platform preferences and system settings.",
    icon: Settings,
    href: "/admin/settings",
  },
];

function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(value ?? 0);
}

export default function AdminDashboardContent() {
  const [overview, setOverview] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // Initial dashboard data request.
  useEffect(() => {
    const controller = new AbortController();

    adminApi
      .getOverview({ signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;

        setOverview(response.data);
        setError("");
      })
      .catch((err) => {
        if (controller.signal.aborted || err.name === "AbortError") {
          return;
        }

        setError(
          err.message || "Unable to load platform statistics."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  // Manual dashboard refresh.
  const handleRefresh = async () => {
    setIsLoading(true);
    setError("");

    try {
      const response = await adminApi.getOverview();

      setOverview(response.data);

      toast.success("Dashboard statistics refreshed.");
    } catch (err) {
      setError(
        err.message || "Unable to refresh dashboard statistics."
      );

      toast.error(err.message || "Dashboard refresh failed.");
    } finally {
      setIsLoading(false);
    }
  };

  const stats = [
    {
      title: "Total Users",
      value: overview?.users?.total,
      description: `${formatNumber(overview?.users?.active)} active users`,
      icon: Users,
    },
    {
      title: "Total Prompts",
      value: overview?.prompts?.total,
      description: `${formatNumber(overview?.prompts?.versions)} prompt versions`,
      icon: FileText,
    },
    {
      title: "Prompt Templates",
      value: overview?.templates?.total,
      description: `${formatNumber(overview?.templates?.published)} published templates`,
      icon: ChartNoAxesCombined,
    },
    {
      title: "Collections",
      value: overview?.collections?.total,
      description: "Saved prompt collections",
      icon: FolderOpen,
    },
  ];

  return (
    <div className="animate-fade-in space-y-8">
      {/* Welcome */}
      <section className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/15 via-surface to-surface p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-primary/10 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-3xl">
            <Badge variant="primary" className="mb-4">
              <ShieldCheck size={13} className="mr-1.5" />
              Administrator workspace
            </Badge>

            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
              Platform Overview
              <span className="block text-primary-soft">
                Everything under control.
              </span>
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-7 text-secondary sm:text-base">
              Monitor platform performance, manage users, oversee prompt
              templates, and maintain system operations from one place.
            </p>
          </div>

          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={isLoading}
            className="shrink-0"
          >
            <RefreshCw
              size={15}
              className={isLoading ? "animate-spin" : ""}
            />
            Refresh statistics
          </Button>
        </div>
      </section>

      {/* Statistics */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold">
            Platform Statistics
          </h2>

          <p className="mt-1 text-xs text-muted">
            Live metrics retrieved from your platform database.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-xl border border-error/20 bg-error/5 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                size={18}
                className="mt-0.5 shrink-0 text-error"
              />

              <div>
                <p className="text-sm font-semibold">
                  Unable to load statistics
                </p>

                <p className="mt-1 text-xs text-secondary">
                  {error}
                </p>
              </div>
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={handleRefresh}
              disabled={isLoading}
            >
              Try again
            </Button>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <Card key={stat.title}>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-muted">
                      {stat.title}
                    </p>

                    <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon size={18} />
                    </div>
                  </div>

                  <div className="mt-4">
                    {isLoading && !overview ? (
                      <LoaderCircle
                        size={25}
                        className="animate-spin text-primary"
                      />
                    ) : (
                      <p className="font-display text-3xl font-bold tabular-nums">
                        {formatNumber(stat.value)}
                      </p>
                    )}

                    <p className="mt-1 text-xs text-muted">
                      {stat.description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Additional template metrics */}
      {overview && (
        <section className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-muted">Inactive Users</p>

              <p className="mt-2 font-display text-2xl font-bold tabular-nums">
                {formatNumber(overview.users?.inactive)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-muted">Draft Templates</p>

              <p className="mt-2 font-display text-2xl font-bold tabular-nums">
                {formatNumber(overview.templates?.drafts)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-muted">Template Usage</p>

              <p className="mt-2 font-display text-2xl font-bold tabular-nums">
                {formatNumber(overview.templates?.totalUsage)}
              </p>
            </CardContent>
          </Card>
        </section>
      )}

      {/* Administration modules */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold">
            Administration Modules
          </h2>

          <p className="mt-1 text-xs text-muted">
            Access and manage all available platform administration tools.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {modules.map((module) => {
            const Icon = module.icon;

            return (
              <Link
                key={module.title}
                href={module.href}
                className="group block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Card className="h-full transition-all duration-200 group-hover:border-primary/40 group-hover:bg-primary/[0.03]">
                  <CardContent className="flex items-start gap-4 p-5">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
                      <Icon size={21} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold">
                          {module.title}
                        </h3>

                        <Badge variant="success">
                          Available
                        </Badge>
                      </div>

                      <p className="mt-2 text-xs leading-6 text-muted">
                        {module.description}
                      </p>
                    </div>

                    <ArrowUpRight
                      size={17}
                      className="shrink-0 text-muted transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                    />
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Security information */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <LockKeyhole size={18} className="text-success" />
            <CardTitle>Access & Security</CardTitle>
          </div>

          <CardDescription>
            Your administration workspace is protected by role-based access
            control.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success/20 bg-success/5 p-4">
            <div>
              <p className="text-sm font-semibold">
                Administrator access is active
              </p>

              <p className="mt-1 text-xs text-muted">
                You are viewing the protected admin workspace.
              </p>
            </div>

            <Badge variant="success">
              <ShieldCheck size={12} className="mr-1" />
              Protected
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
