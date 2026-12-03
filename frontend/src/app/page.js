"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  WandSparkles,
  GitCompareArrows,
  Library,
  ArrowUpRight,
  Clock3,
  Zap,
  Target,
  Plus,
  TrendingUp,
  Star,
  FolderKanban,
  FileText,
  RefreshCw,
  Activity,
  BookOpen,
} from "lucide-react";

import AppShell from "@/components/layout/AppShell";
import Badge from "@/components/ui/Badge";
import RouteGuard from "@/components/auth/RouteGuard";
import { useAuth } from "@/context/AuthContext";
import dashboardApi from "@/lib/api/dashboardApi";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/Card";

const features = [
  {
    title: "Prompt Builder",
    description: "Transform simple ideas into detailed, structured prompts.",
    icon: Sparkles,
    href: "/builder",
    label: "Generate",
    color: "text-primary",
    background: "bg-primary/10",
  },
  {
    title: "Prompt Optimizer",
    description: "Improve clarity, context, and structure using AI.",
    icon: WandSparkles,
    href: "/optimizer",
    label: "Optimize",
    color: "text-success",
    background: "bg-success/10",
  },
  {
    title: "Prompt Comparison",
    description: "Compare two prompts and evaluate their quality.",
    icon: GitCompareArrows,
    href: "/comparison",
    label: "Compare",
    color: "text-info",
    background: "bg-info/10",
  },
  {
    title: "Prompt Library",
    description: "Save, organize, and reuse your best prompts.",
    icon: Library,
    href: "/library",
    label: "Explore",
    color: "text-warning",
    background: "bg-warning/10",
  },
];

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const formatCategory = (category = "") =>
  category.charAt(0).toUpperCase() + category.slice(1);

const activityLabels = {
  original: "Original prompt created",
  optimized: "Prompt optimized",
  edited: "Prompt edited",
};

function DashboardLoading() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="h-52 rounded-2xl bg-elevated" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-36 rounded-2xl border border-border bg-surface"
          />
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="h-80 rounded-2xl border border-border bg-surface xl:col-span-2" />
        <div className="h-80 rounded-2xl border border-border bg-surface" />
      </div>
    </div>
  );
}

function DashboardError({ message, onRetry }) {
  return (
    <Card>
      <CardContent className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-error/10 text-error">
          <Activity size={22} />
        </div>

        <h2 className="mt-4 text-base font-semibold">
          Unable to load your dashboard
        </h2>

        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
          {message}
        </p>

        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
        >
          <RefreshCw size={15} />
          Try again
        </button>
      </CardContent>
    </Card>
  );
}

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-elevated/40 px-5 text-center">
      <div className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Icon size={20} />
      </div>

      <p className="mt-3 text-sm font-semibold">{title}</p>

      <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted">
        {description}
      </p>
    </div>
  );
}

function DashboardContent() {
  const { user } = useAuth();

  const [overview, setOverview] = useState(null);
  const [categories, setCategories] = useState([]);
  const [recentPrompts, setRecentPrompts] = useState([]);
  const [activities, setActivities] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async (signal) => {
    setIsLoading(true);
    setError("");

    try {
      const [
        overviewResponse,
        categoriesResponse,
        promptsResponse,
        activityResponse,
      ] = await Promise.all([
        dashboardApi.getOverview({ signal }),
        dashboardApi.getCategories({ signal }),
        dashboardApi.getRecentPrompts({ signal }),
        dashboardApi.getRecentActivity({ signal }),
      ]);

      if (signal?.aborted) return;

      setOverview(overviewResponse.data?.overview || {});
      setCategories(categoriesResponse.data?.categories || []);
      setRecentPrompts(promptsResponse.data?.prompts || []);
      setActivities(activityResponse.data?.activities || []);
    } catch (requestError) {
      if (requestError.name === "AbortError" || signal?.aborted) {
        return;
      }

      setError(requestError.message || "Something went wrong while loading your dashboard.");
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    loadDashboard(controller.signal);

    return () => controller.abort();
  }, [loadDashboard]);

  const stats = [
    {
      label: "Total Prompts",
      value: overview?.totalPrompts ?? 0,
      description: "Prompts in your library",
      icon: FileText,
      color: "text-primary",
      background: "bg-primary/10",
    },
    {
      label: "Favorite Prompts",
      value: overview?.favoritePrompts ?? 0,
      description: "Your starred prompts",
      icon: Star,
      color: "text-warning",
      background: "bg-warning/10",
    },
    {
      label: "Collections",
      value: overview?.totalCollections ?? 0,
      description: "Your organized collections",
      icon: FolderKanban,
      color: "text-success",
      background: "bg-success/10",
    },
    {
      label: "Prompt Versions",
      value: overview?.totalVersions ?? 0,
      description: "Saved prompt versions",
      icon: GitCompareArrows,
      color: "text-info",
      background: "bg-info/10",
    },
  ];

  const activeCategories = categories.filter((item) => item.count > 0);

  const maxCategoryCount = Math.max(
    1,
    ...activeCategories.map((item) => item.count)
  );

  const userName = user?.name?.trim()?.split(/\s+/)[0] || "there";

  if (isLoading) {
    return <DashboardLoading />;
  }

  if (error) {
    return <DashboardError message={error} onRetry={() => loadDashboard()} />;
  }

  return (
    <div className="animate-fade-in space-y-8">
      {/* Welcome */}
      <section className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/15 via-surface to-surface p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-primary/10 blur-3xl" />

        <div className="relative z-10 max-w-2xl">
          <Badge variant="primary" className="mb-4">
            <Sparkles size={12} className="mr-1.5" />
            AI-powered workspace
          </Badge>

          <h1 className="font-display text-2xl font-bold leading-tight tracking-tight sm:text-3xl lg:text-4xl">
            Welcome back, {userName}!
            <span className="block text-primary-soft">
              Ready to build smarter prompts?
            </span>
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-7 text-secondary sm:text-base">
            Create, optimize, compare, and organize your AI prompts
            in one focused workspace.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/builder"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-white shadow-sm shadow-primary/15 transition-colors hover:bg-primary-hover"
            >
              <Plus size={16} />
              Create a Prompt
            </Link>

            <Link
              href="/templates"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-transparent px-4 text-sm font-medium text-secondary transition-colors hover:bg-hover hover:text-foreground"
            >
              Explore Templates
              <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold">
            Workspace Overview
          </h2>

          <p className="mt-1 text-xs text-muted">
            Your actual prompt library statistics.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <Card key={stat.label}>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-muted">
                      {stat.label}
                    </p>

                    <div
                      className={`flex size-9 items-center justify-center rounded-xl ${stat.background} ${stat.color}`}
                    >
                      <Icon size={18} />
                    </div>
                  </div>

                  <div className="mt-4">
                    <p className="font-display text-3xl font-bold tabular-nums">
                      {stat.value.toLocaleString()}
                    </p>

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

      {/* Main features */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold">
              AI Prompt Tools
            </h2>

            <p className="mt-1 text-xs text-muted">
              Choose a tool to get started.
            </p>
          </div>

          <Badge variant="success">4 core tools</Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <Card
                key={feature.title}
                className="group transition-colors duration-200 hover:border-primary/40"
              >
                <CardHeader>
                  <div
                    className={`mb-2 flex size-11 items-center justify-center rounded-xl ${feature.background} ${feature.color}`}
                  >
                    <Icon size={21} />
                  </div>

                  <CardTitle>{feature.title}</CardTitle>

                  <CardDescription>
                    {feature.description}
                  </CardDescription>
                </CardHeader>

                <CardContent>
                  <Link
                    href={feature.href}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-primary transition-colors hover:text-primary-soft"
                  >
                    {feature.label}
                    <ArrowUpRight size={14} />
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Recent prompts and categories */}
      <section className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle>Recent Prompts</CardTitle>
                <CardDescription>
                  Your five most recently updated prompts.
                </CardDescription>
              </div>

              <Link
                href="/library"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:text-primary-soft"
              >
                View library
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </CardHeader>

          <CardContent>
            {recentPrompts.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="Your library is empty"
                description="Create your first prompt and it will appear here."
              />
            ) : (
              <div className="divide-y divide-border">
                {recentPrompts.map((prompt) => (
                  <div
                    key={prompt._id}
                    className="flex items-start gap-3 py-4 first:pt-0 last:pb-0"
                  >
                    <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <FileText size={17} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold">
                          {prompt.title}
                        </p>

                        {prompt.isFavorite && (
                          <Star
                            size={13}
                            className="shrink-0 fill-warning text-warning"
                          />
                        )}
                      </div>

                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                        {prompt.description || "No description provided."}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <Badge variant="default">
                          {formatCategory(prompt.category)}
                        </Badge>

                        <span className="text-[11px] text-muted">
                          Updated {formatDate(prompt.updatedAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Prompt Categories</CardTitle>
            <CardDescription>
              Distribution of your saved prompts.
            </CardDescription>
          </CardHeader>

          <CardContent>
            {activeCategories.length === 0 ? (
              <EmptyState
                icon={Target}
                title="No category data yet"
                description="Save prompts to see your category distribution."
              />
            ) : (
              <div className="space-y-5">
                {activeCategories
                  .slice()
                  .sort((a, b) => b.count - a.count)
                  .slice(0, 7)
                  .map((item) => (
                    <div key={item.category}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <span className="text-xs font-medium">
                          {formatCategory(item.category)}
                        </span>

                        <span className="text-xs tabular-nums text-muted">
                          {item.count}
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-elevated">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-500"
                          style={{
                            width: `${(item.count / maxCategoryCount) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Recent activity and quick start */}
      <section className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>
                  Your latest prompt-version events.
                </CardDescription>
              </div>

              <Clock3 size={18} className="text-muted" />
            </div>
          </CardHeader>

          <CardContent>
            {activities.length === 0 ? (
              <EmptyState
                icon={Activity}
                title="No activity yet"
                description="Your prompt creation and editing history will appear here."
              />
            ) : (
              <div className="space-y-4">
                {activities.map((activity) => (
                  <div
                    key={activity._id}
                    className="flex items-start gap-3"
                  >
                    <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Zap size={16} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold">
                        {activityLabels[activity.source] ||
                          "Prompt activity"}
                      </p>

                      <p className="mt-1 truncate text-xs text-secondary">
                        {activity.prompt?.title || "Prompt"}
                        {activity.versionNumber
                          ? ` · Version ${activity.versionNumber}`
                          : ""}
                      </p>

                      {activity.changeNote && (
                        <p className="mt-1 line-clamp-2 text-[11px] text-muted">
                          {activity.changeNote}
                        </p>
                      )}

                      <p className="mt-1 text-[11px] text-muted">
                        {formatDate(activity.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Start</CardTitle>
            <CardDescription>
              Start working with your prompts.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-3">
            <Link
              href="/builder"
              className="flex items-center gap-3 rounded-xl border border-border p-3 transition-colors hover:bg-hover"
            >
              <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Plus size={17} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold">Create a prompt</p>
                <p className="mt-0.5 text-[11px] text-muted">
                  Start with an idea
                </p>
              </div>

              <ArrowUpRight size={15} className="text-muted" />
            </Link>

            <Link
              href="/optimizer"
              className="flex items-center gap-3 rounded-xl border border-border p-3 transition-colors hover:bg-hover"
            >
              <div className="flex size-9 items-center justify-center rounded-lg bg-success/10 text-success">
                <TrendingUp size={17} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold">Improve a prompt</p>
                <p className="mt-0.5 text-[11px] text-muted">
                  Optimize an existing prompt
                </p>
              </div>

              <ArrowUpRight size={15} className="text-muted" />
            </Link>

            <Link
              href="/templates"
              className="flex items-center gap-3 rounded-xl border border-border p-3 transition-colors hover:bg-hover"
            >
              <div className="flex size-9 items-center justify-center rounded-lg bg-info/10 text-info">
                <BookOpen size={17} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold">Explore templates</p>
                <p className="mt-0.5 text-[11px] text-muted">
                  Start with a ready-made prompt
                </p>
              </div>

              <ArrowUpRight size={15} className="text-muted" />
            </Link>
          </CardContent>
        </Card>
      </section>

      <footer className="border-t border-border pt-5 text-center text-xs text-muted">
        Smarter Prompt System · Your AI Prompt Workspace
      </footer>
    </div>
  );
}

export default function Home() {
  return (
    <RouteGuard allowedRoles={["user"]}>
      <AppShell>
        <DashboardContent />
      </AppShell>
    </RouteGuard>
  );
}