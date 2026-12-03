"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/Card";

function formatDate(value) {
  if (!value) return "";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export default function PromptActivityChart({ data = [], loading = false }) {
  const hasData = data.some((item) => item.count > 0);

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Prompt Activity</CardTitle>
        <CardDescription>
          Daily prompt creation during the selected period.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="h-[280px] animate-pulse rounded-xl bg-elevated" />
        ) : !hasData ? (
          <div className="flex h-[280px] items-center justify-center rounded-xl border border-dashed border-border">
            <p className="text-sm text-muted">
              No prompt activity in this period.
            </p>
          </div>
        ) : (
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data}
                margin={{ top: 10, right: 12, left: -18, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="promptActivityGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#A78BFA" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#A78BFA" stopOpacity={0.02} />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  stroke="var(--color-border)"
                  strokeDasharray="4 4"
                  vertical={false}
                />

                <XAxis
                  dataKey="date"
                  tickFormatter={formatDate}
                  tick={{ fill: "var(--color-muted)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={25}
                />

                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "var(--color-muted)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip
                  labelFormatter={formatDate}
                  contentStyle={{
                    backgroundColor: "var(--color-surface)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "12px",
                    color: "var(--color-foreground)",
                    fontSize: "12px",
                  }}
                />

                <Area
                  type="monotone"
                  dataKey="count"
                  name="Prompts created"
                  stroke="#A78BFA"
                  strokeWidth={2.5}
                  fill="url(#promptActivityGradient)"
                  activeDot={{ r: 5, fill: "#A78BFA" }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}