"use client";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/Card";

const COLORS = [
  "#8B5CF6",
  "#06B6D4",
  "#10B981",
  "#F59E0B",
  "#EC4899",
  "#6366F1",
  "#14B8A6",
  "#F97316",
  "#A78BFA",
];

function formatCategory(value) {
  return String(value || "Other")
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function PromptCategoryChart({
  data = [],
  loading = false,
}) {
  const chartData = data
    .filter((item) => Number(item.count) > 0)
    .map((item) => ({
      ...item,
      name: formatCategory(item.category),
      value: Number(item.count),
    }));

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Prompt Categories</CardTitle>
        <CardDescription>
          Distribution of prompts by category in the selected period.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="h-[300px] animate-pulse rounded-xl bg-elevated" />
        ) : chartData.length === 0 ? (
          <div className="flex h-[300px] items-center justify-center rounded-xl border border-dashed border-border">
            <p className="text-sm text-muted">
              No category data available for this period.
            </p>
          </div>
        ) : (
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={62}
                  outerRadius={100}
                  paddingAngle={3}
                  stroke="none"
                >
                  {chartData.map((item, index) => (
                    <Cell
                      key={item.category}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>

                <Tooltip
                  formatter={(value, name) => [
                    new Intl.NumberFormat("en-US").format(value),
                    name,
                  ]}
                  contentStyle={{
                    backgroundColor: "var(--color-surface)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "12px",
                    color: "var(--color-foreground)",
                    fontSize: "12px",
                  }}
                />

                <Legend
                  verticalAlign="bottom"
                  iconType="circle"
                  iconSize={8}
                  formatter={(value) => (
                    <span className="text-xs text-secondary">{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}