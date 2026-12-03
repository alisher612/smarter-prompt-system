"use client";

import { FileText, TrendingUp, Layers3 } from "lucide-react";

import Badge from "@/components/ui/Badge";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/Card";

function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(value ?? 0);
}

function formatCategory(value) {
  return String(value || "Other")
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function TemplateAnalytics({
  data,
  loading = false,
}) {
  const categories = data?.categoryBreakdown || [];
  const mostUsed = data?.mostUsedTemplates || [];

  const maxCategoryUsage = Math.max(
    ...categories.map((item) => item.totalUsage || 0),
    1
  );

  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-display text-base font-semibold">
          Template Insights
        </h2>
        <p className="mt-1 text-xs text-muted">
          All-time performance and usage of prompt templates.
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Layers3 size={17} className="text-primary" />
              <CardTitle>Category Breakdown</CardTitle>
            </div>
            <CardDescription>
              Published and draft templates grouped by category.
            </CardDescription>
          </CardHeader>

          <CardContent>
            {loading ? (
              <div className="space-y-5">
                {[1, 2, 3, 4].map((item) => (
                  <div key={item} className="space-y-2">
                    <div className="h-3 w-1/3 animate-pulse rounded bg-elevated" />
                    <div className="h-2 animate-pulse rounded-full bg-elevated" />
                  </div>
                ))}
              </div>
            ) : categories.length === 0 ? (
              <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-border">
                <p className="text-sm text-muted">
                  No template category data available.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {categories.map((item) => {
                  const percentage =
                    item.totalUsage > 0
                      ? (item.totalUsage / maxCategoryUsage) * 100
                      : 0;

                  return (
                    <div key={item.category} className="space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-medium">
                          {formatCategory(item.category)}
                        </span>

                        <div className="flex items-center gap-3 text-xs text-muted">
                          <span>{formatNumber(item.count)} templates</span>
                          <span className="font-semibold tabular-nums text-foreground">
                            {formatNumber(item.totalUsage)} uses
                          </span>
                        </div>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-elevated">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader>
            <div className="flex items-center gap-2">
              <TrendingUp size={17} className="text-primary" />
              <CardTitle>Most Used Templates</CardTitle>
            </div>
            <CardDescription>
              The five templates with the highest usage counts.
            </CardDescription>
          </CardHeader>

          <CardContent>
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((item) => (
                  <div key={item} className="h-14 animate-pulse rounded-xl bg-elevated" />
                ))}
              </div>
            ) : mostUsed.length === 0 ? (
              <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-border">
                <p className="text-sm text-muted">
                  No template usage recorded yet.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {mostUsed.map((template, index) => (
                  <div
                    key={template.slug}
                    className="flex items-center gap-3 rounded-xl border border-border bg-background/50 p-3"
                  >
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 font-display text-sm font-bold text-primary">
                      {index + 1}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">
                        {template.title}
                      </p>

                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="text-xs text-muted">
                          {formatCategory(template.category)}
                        </span>

                        <Badge
                          variant={
                            template.status === "published"
                              ? "success"
                              : "warning"
                          }
                        >
                          {template.status}
                        </Badge>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <FileText size={13} className="text-muted" />
                        <span className="text-sm font-bold tabular-nums">
                          {formatNumber(template.usageCount)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10px] text-muted">uses</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}