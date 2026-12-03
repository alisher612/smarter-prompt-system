"use client";

import { Card, CardContent } from "@/components/ui/Card";

export default function AnalyticsStatCard({
  title,
  value,
  description,
  icon: Icon,
  accent = "primary",
  loading = false,
}) {
  const accentStyles = {
    primary: "bg-primary/10 text-primary",
    success: "bg-success/10 text-success",
    info: "bg-info/10 text-info",
    warning: "bg-warning/10 text-warning",
  };

  const iconStyle = accentStyles[accent] || accentStyles.primary;

  return (
    <Card className="transition-colors duration-200 hover:border-primary/25">
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-medium text-muted">{title}</p>

          <div
            className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}
          >
            <Icon size={19} />
          </div>
        </div>

        <div className="mt-4">
          {loading ? (
            <div className="h-9 w-24 animate-pulse rounded-lg bg-elevated" />
          ) : (
            <p className="font-display text-2xl font-bold tabular-nums sm:text-3xl">
              {new Intl.NumberFormat("en-US").format(value ?? 0)}
            </p>
          )}

          <p className="mt-1.5 text-xs text-muted">{description}</p>
        </div>
      </CardContent>
    </Card>
  );
}