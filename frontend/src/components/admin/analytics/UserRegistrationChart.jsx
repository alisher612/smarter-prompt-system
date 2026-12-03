"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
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

function EmptyChart() {
  return (
    <div className="flex h-[280px] items-center justify-center rounded-xl border border-dashed border-border">
      <p className="text-sm text-muted">
        No registration activity in this period.
      </p>
    </div>
  );
}

export default function UserRegistrationChart({ data = [], loading = false }) {
  const hasData = data.some((item) => item.count > 0);

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>User Registrations</CardTitle>
        <CardDescription>
          Daily new user registrations during the selected period.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="h-[280px] animate-pulse rounded-xl bg-elevated" />
        ) : !hasData ? (
          <EmptyChart />
        ) : (
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data}
                margin={{ top: 10, right: 12, left: -18, bottom: 4 }}
              >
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

                <Line
                  type="monotone"
                  dataKey="count"
                  name="New users"
                  stroke="#8B5CF6"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5, fill: "#8B5CF6" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}