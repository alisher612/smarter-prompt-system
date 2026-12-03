"use client";

import { useCallback, useEffect, useState } from "react";
import {
    Users,
    UserCheck,
    FileText,
    Layers3,
    FolderOpen,
    Copy,
    RefreshCw,
    AlertCircle,
    ChartNoAxesCombined,
    Activity,
} from "lucide-react";
import { toast } from "sonner";

import adminApi from "@/lib/api/adminApi";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";

import {
    Card,
    CardContent,
} from "@/components/ui/Card";

import AnalyticsStatCard from "./AnalyticsStatCard";
import UserRegistrationChart from "./UserRegistrationChart";
import PromptActivityChart from "./PromptActivityChart";
import PromptCategoryChart from "./PromptCategoryChart";
import TemplateAnalytics from "./TemplateAnalytics";

const PERIOD_OPTIONS = [
    { label: "7 days", value: 7 },
    { label: "30 days", value: 30 },
    { label: "90 days", value: 90 },
    { label: "365 days", value: 365 },
];

function formatNumber(value) {
    return new Intl.NumberFormat("en-US").format(value ?? 0);
}

export default function AdminAnalyticsContent() {
    const [period, setPeriod] = useState(30);
    const [overview, setOverview] = useState(null);
    const [userAnalytics, setUserAnalytics] = useState(null);
    const [promptAnalytics, setPromptAnalytics] = useState(null);
    const [templateAnalytics, setTemplateAnalytics] = useState(null);

    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchAnalytics = useCallback(async (signal) => {
        setIsLoading(true);
        setError("");

        try {
            const [overviewResponse, usersResponse, promptsResponse, templatesResponse] =
                await Promise.all([
                    adminApi.getOverview({ signal }),
                    adminApi.getUserAnalytics({ days: period }, { signal }),
                    adminApi.getPromptAnalytics({ days: period }, { signal }),
                    adminApi.getTemplateAnalytics({ signal }),
                ]);

            if (signal?.aborted) return;

            setOverview(overviewResponse.data);
            setUserAnalytics(usersResponse.data);
            setPromptAnalytics(promptsResponse.data);
            setTemplateAnalytics(templatesResponse.data);
            return true;
        } catch (err) {
            if (signal?.aborted || err.name === "AbortError") return;

            setError(err.message || "Unable to load analytics data.");
            return false;
        } finally {
            if (!signal?.aborted) {
                setIsLoading(false);
            }
        }
    }, [period]);

    // Load analytics whenever the selected period changes.
    useEffect(() => {
        const controller = new AbortController();

        const timeoutId = setTimeout(() => {
            fetchAnalytics(controller.signal);
        }, 0);

        return () => {
            clearTimeout(timeoutId);
            controller.abort();
        };
    }, [fetchAnalytics]);

    const handleRefresh = async () => {
        const success = await fetchAnalytics();

        if (success) {
            toast.success("Analytics data refreshed.");
        } else {
            toast.error("Unable to refresh analytics.");
        }
    };

    const stats = [
        {
            title: "Total Users",
            value: overview?.users?.total,
            description: "Registered platform accounts",
            icon: Users,
            accent: "primary",
        },
        {
            title: "Active Users",
            value: overview?.users?.active,
            description: `${formatNumber(overview?.users?.inactive)} inactive accounts`,
            icon: UserCheck,
            accent: "success",
        },
        {
            title: "Total Prompts",
            value: overview?.prompts?.total,
            description: `${formatNumber(overview?.prompts?.versions)} prompt versions`,
            icon: FileText,
            accent: "info",
        },
        {
            title: "Prompt Collections",
            value: overview?.collections?.total,
            description: "Saved prompt collections",
            icon: FolderOpen,
            accent: "warning",
        },
        {
            title: "Total Templates",
            value: overview?.templates?.total,
            description: `${formatNumber(overview?.templates?.published)} published`,
            icon: Layers3,
            accent: "primary",
        },
        {
            title: "Template Usage",
            value: overview?.templates?.totalUsage,
            description: "All-time template usage",
            icon: Copy,
            accent: "success",
        },
        {
            title: "New Users",
            value: userAnalytics?.totalNewUsers,
            description: `Last ${period} days`,
            icon: UserCheck,
            accent: "info",
        },
        {
            title: "New Prompts",
            value: promptAnalytics?.totalNewPrompts,
            description: `Last ${period} days`,
            icon: Activity,
            accent: "warning",
        },
    ];

    return (
        <div className="animate-fade-in space-y-8">
            {/* Page heading */}
            <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                <div>
                    <div className="mb-3 flex items-center gap-2">
                        <Badge variant="primary">
                            <ChartNoAxesCombined size={13} className="mr-1.5" />
                            Platform insights
                        </Badge>
                    </div>

                    <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                        Platform Analytics
                    </h1>

                    <p className="mt-2 max-w-2xl text-sm leading-6 text-secondary">
                        Monitor user growth, prompt activity, category distribution, and
                        template performance across your platform.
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
                    Refresh analytics
                </Button>
            </section>

            {/* Period filter */}
            <Card>
                <CardContent className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
                    <div>
                        <p className="text-sm font-semibold">Analytics period</p>
                        <p className="mt-1 text-xs text-muted">
                            Select the time range for user and prompt activity.
                        </p>
                    </div>

                    <div
                        className="flex flex-wrap gap-2"
                        role="group"
                        aria-label="Analytics date range"
                    >
                        {PERIOD_OPTIONS.map((option) => (
                            <button
                                key={option.value}
                                type="button"
                                onClick={() => setPeriod(option.value)}
                                aria-pressed={period === option.value}
                                disabled={isLoading}
                                className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${period === option.value
                                        ? "border-primary/30 bg-primary/10 text-primary-soft"
                                        : "border-border bg-background text-secondary hover:bg-hover hover:text-foreground"
                                    }`}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* Error message */}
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
                                Unable to load analytics
                            </p>
                            <p className="mt-1 text-xs text-secondary">{error}</p>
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

            {/* KPI cards */}
            <section className="space-y-4">
                <div>
                    <h2 className="font-display text-base font-semibold">
                        Platform Performance
                    </h2>
                    <p className="mt-1 text-xs text-muted">
                        Key platform metrics and activity summaries.
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {stats.map((stat) => (
                        <AnalyticsStatCard
                            key={stat.title}
                            {...stat}
                            loading={isLoading && !overview}
                        />
                    ))}
                </div>
            </section>

            {/* User and prompt trends */}
            <section className="space-y-4">
                <div>
                    <h2 className="font-display text-base font-semibold">
                        Activity Trends
                    </h2>
                    <p className="mt-1 text-xs text-muted">
                        Daily activity over the selected {period}-day period.
                    </p>
                </div>

                <div className="grid min-w-0 gap-4 xl:grid-cols-2">
                    <UserRegistrationChart
                        data={userAnalytics?.data || []}
                        loading={isLoading && !userAnalytics}
                    />

                    <PromptActivityChart
                        data={promptAnalytics?.dailyTrends || []}
                        loading={isLoading && !promptAnalytics}
                    />
                </div>
            </section>

            {/* Prompt category distribution */}
            <section className="space-y-4">
                <div>
                    <h2 className="font-display text-base font-semibold">
                        Prompt Distribution
                    </h2>
                    <p className="mt-1 text-xs text-muted">
                        Understand which prompt categories are being used.
                    </p>
                </div>

                <div className="grid gap-4 xl:grid-cols-2">
                    <PromptCategoryChart
                        data={promptAnalytics?.categoryBreakdown || []}
                        loading={isLoading && !promptAnalytics}
                    />

                    <Card>
                        <CardContent className="p-5">
                            <div className="flex items-center gap-2">
                                <Activity size={18} className="text-primary" />
                                <h3 className="text-sm font-semibold">
                                    Prompt Activity Summary
                                </h3>
                            </div>

                            <p className="mt-2 text-xs leading-6 text-muted">
                                Total prompts created within the selected period, grouped by
                                category.
                            </p>

                            <div className="mt-5 space-y-3">
                                {(promptAnalytics?.categoryBreakdown || []).length === 0 &&
                                    !isLoading ? (
                                    <p className="rounded-xl border border-dashed border-border p-5 text-center text-sm text-muted">
                                        No prompt categories recorded in this period.
                                    </p>
                                ) : (
                                    (promptAnalytics?.categoryBreakdown || [])
                                        .slice()
                                        .sort((a, b) => b.count - a.count)
                                        .map((item) => (
                                            <div
                                                key={item.category}
                                                className="flex items-center justify-between gap-3"
                                            >
                                                <span className="text-sm capitalize text-secondary">
                                                    {String(item.category).replace(/[-_]/g, " ")}
                                                </span>
                                                <span className="text-sm font-semibold tabular-nums">
                                                    {formatNumber(item.count)}
                                                </span>
                                            </div>
                                        ))
                                )}

                                {isLoading && !promptAnalytics && (
                                    <div className="h-32 animate-pulse rounded-xl bg-elevated" />
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </section>

            {/* All-time template analytics */}
            <TemplateAnalytics
                data={templateAnalytics}
                loading={isLoading && !templateAnalytics}
            />

            {/* Data scope note */}
            <p className="text-center text-[11px] leading-5 text-muted">
                User and prompt trends reflect the selected date range. Template
                statistics represent all-time usage.
            </p>
        </div>
    );
}