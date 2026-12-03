"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BrainCircuit,
  CheckCircle2,
  Clock3,
  Cpu,
  Database,
  Gauge,
  HardDrive,
  RefreshCw,
  Server,
  ShieldCheck,
  Terminal,
  XCircle,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

import adminApi from "@/lib/api/adminApi";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";

const REFRESH_INTERVAL = 30_000;

function formatUptime(seconds = 0) {
  if (!Number.isFinite(seconds)) return "—";

  const total = Math.max(0, Math.floor(seconds));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remainingSeconds = total % 60;

  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${remainingSeconds}s`;

  return `${remainingSeconds}s`;
}

function formatBytesToMB(value) {
  if (!Number.isFinite(value)) return "—";
  return `${value.toFixed(1)} MB`;
}

function formatResponseTime(value) {
  if (!Number.isFinite(value)) return "—";
  return `${value.toFixed(2)} ms`;
}

function formatTimestamp(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString();
}

function getStatusVariant(status) {
  if (["healthy", "running", "connected"].includes(status)) {
    return "success";
  }

  if (["configured"].includes(status)) {
    return "info";
  }

  if (["degraded", "connecting", "disconnecting"].includes(status)) {
    return "warning";
  }

  if (["disconnected", "not_configured", "error"].includes(status)) {
    return "error";
  }

  return "default";
}

function StatusIcon({ status }) {
  if (["healthy", "running", "connected"].includes(status)) {
    return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
  }

  if (["degraded", "connecting", "disconnecting"].includes(status)) {
    return <AlertTriangle className="h-4 w-4 text-amber-500" />;
  }

  if (["disconnected", "not_configured", "error"].includes(status)) {
    return <XCircle className="h-4 w-4 text-red-500" />;
  }

  return <Activity className="h-4 w-4 text-muted" />;
}

function MetricCard({ title, value, description, icon: Icon, trend }) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-muted">{title}</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
              {value}
            </p>
            <p className="mt-1 text-xs text-muted">{description}</p>
          </div>

          <div className="rounded-xl bg-primary/10 p-3 text-primary">
            <Icon className="h-5 w-5" />
          </div>
        </div>

        {trend && (
          <div className="mt-3 flex items-center gap-1 text-xs text-muted">
            {trend}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ServiceStatus({ title, description, status, detail, icon: Icon }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-background/60 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <div className="rounded-lg bg-primary/10 p-2.5 text-primary">
          <Icon className="h-5 w-5" />
        </div>

        <div className="min-w-0">
          <p className="font-medium text-foreground">{title}</p>
          <p className="mt-0.5 text-xs text-muted">{description}</p>
          {detail && (
            <p className="mt-1 break-words text-xs text-muted">{detail}</p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <StatusIcon status={status} />
        <Badge variant={getStatusVariant(status)}>
          {String(status || "unknown").replaceAll("_", " ")}
        </Badge>
      </div>
    </div>
  );
}

function SectionHeading({ title, description, icon: Icon }) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <div className="rounded-lg bg-primary/10 p-2 text-primary">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <h2 className="font-semibold text-foreground">{title}</h2>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
      <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
      <p className="mt-3 text-sm font-medium text-foreground">{message}</p>
    </div>
  );
}

export default function SystemMonitoringContent() {
  const [health, setHealth] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [apiStats, setApiStats] = useState(null);
  const [errorData, setErrorData] = useState(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const requestInProgress = useRef(false);

  const refreshData = useCallback(async ({ manual = false, signal } = {}) => {
    if (requestInProgress.current) return false;

    requestInProgress.current = true;

    if (manual) {
      setIsRefreshing(true);
    }

    try {
      const [
        healthResponse,
        metricsResponse,
        statsResponse,
        errorsResponse,
      ] = await Promise.all([
        adminApi.getSystemHealth({ signal }),
        adminApi.getSystemMetrics({ signal }),
        adminApi.getSystemApiStats({ signal }),
        adminApi.getSystemErrors({ signal }),
      ]);

      if (signal?.aborted) return false;

      setHealth(healthResponse.data);
      setMetrics(metricsResponse.data);
      setApiStats(statsResponse.data);
      setErrorData(errorsResponse.data);
      setLoadError("");
      setLastUpdated(new Date());

      return true;
    } catch (error) {
      if (error.name === "AbortError") return false;

      const message =
        error.message || "Unable to load system monitoring data.";

      setLoadError(message);

      return false;
    } finally {
      requestInProgress.current = false;
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const initialFetch = setTimeout(() => {
      refreshData({ signal: controller.signal });
    }, 0);

    const interval = setInterval(() => {
      refreshData({ signal: controller.signal });
    }, REFRESH_INTERVAL);

    return () => {
      clearTimeout(initialFetch);
      clearInterval(interval);
      controller.abort();
    };
  }, [refreshData]);

  const handleManualRefresh = async () => {
    const success = await refreshData({ manual: true });

    if (success) {
      toast.success("System monitoring data refreshed.");
    } else {
      toast.error("Unable to refresh system monitoring data.");
    }
  };

  const endpointStats = useMemo(() => {
    const requests = apiStats?.recentRequests || [];
    const grouped = new Map();

    requests.forEach((request) => {
      const key = `${request.method} ${request.path}`;

      if (!grouped.has(key)) {
        grouped.set(key, {
          method: request.method,
          path: request.path,
          count: 0,
          failures: 0,
          totalResponseTime: 0,
        });
      }

      const item = grouped.get(key);
      item.count += 1;
      item.totalResponseTime += request.responseTime || 0;

      if (request.statusCode >= 400) {
        item.failures += 1;
      }
    });

    return Array.from(grouped.values())
      .map((item) => ({
        ...item,
        averageResponseTime:
          item.count > 0 ? item.totalResponseTime / item.count : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [apiStats]);

  const memory = metrics?.memory;
  const server = metrics?.server;
  const services = health?.services;

  const heapUsage = Math.min(
    100,
    Math.max(0, Number(memory?.heapUsagePercent) || 0)
  );

  const hasData = Boolean(health && metrics && apiStats && errorData);

  if (isLoading && !hasData) {
    return (
      <div className="animate-fade-in space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">
            System Monitoring
          </h1>
          <p className="mt-1 text-sm text-muted">
            Monitor platform health, server performance, and API activity.
          </p>
        </div>

        <Card>
          <CardContent className="flex min-h-64 flex-col items-center justify-center p-8 text-center">
            <RefreshCw className="h-8 w-8 animate-spin text-primary" />
            <p className="mt-4 font-medium text-foreground">
              Loading system metrics
            </p>
            <p className="mt-1 text-sm text-muted">
              Fetching health, performance, and API statistics...
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!hasData) {
    return (
      <div className="animate-fade-in space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">
            System Monitoring
          </h1>
          <p className="mt-1 text-sm text-muted">
            Monitor platform health, server performance, and API activity.
          </p>
        </div>

        <Card>
          <CardContent className="flex flex-col items-center justify-center p-8 text-center">
            <AlertTriangle className="h-9 w-9 text-amber-500" />
            <h2 className="mt-4 font-semibold text-foreground">
              Monitoring data unavailable
            </h2>
            <p className="mt-2 max-w-lg text-sm text-muted">
              {loadError || "The monitoring endpoints did not return data."}
            </p>
            <Button
              className="mt-5"
              onClick={handleManualRefresh}
              disabled={isRefreshing}
            >
              <RefreshCw
                className={`mr-2 h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
              />
              Try again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const apiStatus = services?.api?.status || "unknown";
  const databaseStatus = services?.database?.status || "unknown";
  const geminiStatus = services?.gemini?.status || "unknown";
  const geminiDetail = services?.gemini?.availabilityVerified
    ? `Model: ${services.gemini.model || "Not specified"} · Availability verified`
    : `Model: ${services?.gemini?.model || "Not specified"} · Live availability unverified`;

  const recentErrors = errorData?.errors || [];

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-semibold text-foreground">
              System Monitoring
            </h1>
          </div>

          <p className="mt-1 text-sm text-muted">
            Monitor platform health, server performance, and API activity.
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="flex items-center gap-1.5">
              <Clock3 className="h-3.5 w-3.5" />
              Last updated: {formatTimestamp(lastUpdated)}
            </span>
            <span className="hidden sm:inline">·</span>
            <span>Auto-refresh every 30 seconds</span>
          </div>
        </div>

        <Button
          onClick={handleManualRefresh}
          disabled={isRefreshing}
          className="shrink-0"
        >
          <RefreshCw
            className={`mr-2 h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
          />
          {isRefreshing ? "Refreshing..." : "Refresh data"}
        </Button>
      </div>

      {loadError && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
          <div>
            <p className="text-sm font-medium text-foreground">
              Latest refresh failed
            </p>
            <p className="mt-1 text-sm text-muted">
              {loadError} Previously loaded data is still displayed.
            </p>
          </div>
        </div>
      )}

      <section>
        <SectionHeading
          title="Service health"
          description="Current status reported by the backend health endpoint."
          icon={ShieldCheck}
        />

        <div className="grid gap-3">
          <ServiceStatus
            title="API Server"
            description="Backend HTTP service"
            status={apiStatus}
            detail="The API process is reporting its current runtime status."
            icon={Server}
          />

          <ServiceStatus
            title="MongoDB"
            description="Database connectivity"
            status={databaseStatus}
            detail="Connection state reported by the MongoDB driver."
            icon={Database}
          />

          <ServiceStatus
            title="Gemini AI"
            description="AI provider configuration"
            status={geminiStatus}
            detail={geminiDetail}
            icon={BrainCircuit}
          />
        </div>

        <p className="mt-3 text-xs text-muted">
          Gemini status indicates configuration only unless availability is
          explicitly verified. It does not guarantee that a live AI request
          will succeed.
        </p>
      </section>

      <section>
        <SectionHeading
          title="API statistics"
          description={apiStats?.period || "Request statistics since backend startup."}
          icon={Gauge}
        />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            title="Total requests"
            value={(apiStats?.totalRequests || 0).toLocaleString()}
            description="Requests recorded by this process"
            icon={Activity}
          />

          <MetricCard
            title="Successful requests"
            value={(apiStats?.successfulRequests || 0).toLocaleString()}
            description="HTTP status codes 200–399"
            icon={ArrowUpRight}
          />

          <MetricCard
            title="Failed requests"
            value={(apiStats?.failedRequests || 0).toLocaleString()}
            description="HTTP status codes 400 and above"
            icon={ArrowDownRight}
          />

          <MetricCard
            title="Average response"
            value={formatResponseTime(apiStats?.averageResponseTime)}
            description="Average recorded API response time"
            icon={Zap}
          />
        </div>
      </section>

      <section>
        <SectionHeading
          title="Server performance"
          description="Runtime information and Node.js process memory usage."
          icon={Server}
        />

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Cpu className="h-4 w-4 text-primary" />
                Runtime information
              </CardTitle>
              <CardDescription>
                Current backend process details
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-muted">Environment</span>
                <Badge variant="info">{server?.environment || "unknown"}</Badge>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-muted">Node.js version</span>
                <span className="text-sm font-medium text-foreground">
                  {server?.nodeVersion || "—"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-muted">Platform</span>
                <span className="text-sm font-medium text-foreground">
                  {server?.platform || "—"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-muted">Process ID</span>
                <span className="text-sm font-medium tabular-nums text-foreground">
                  {server?.processId ?? "—"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-muted">Server uptime</span>
                <span className="text-sm font-medium text-foreground">
                  {formatUptime(server?.uptimeSeconds)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-muted">Started at</span>
                <span className="text-right text-xs text-foreground">
                  {formatTimestamp(server?.startedAt)}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <HardDrive className="h-4 w-4 text-primary" />
                Memory usage
              </CardTitle>
              <CardDescription>
                Node.js process memory measurements
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted">RSS memory</p>
                  <p className="mt-1 text-xl font-semibold text-foreground">
                    {formatBytesToMB(memory?.rssMB)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted">Heap used</p>
                  <p className="mt-1 text-xl font-semibold text-foreground">
                    {formatBytesToMB(memory?.heapUsedMB)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted">Heap total</p>
                  <p className="mt-1 text-lg font-medium text-foreground">
                    {formatBytesToMB(
                      Number.isFinite(memory?.heapTotalBytes)
                        ? memory.heapTotalBytes / (1024 * 1024)
                        : NaN
                    )}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted">External memory</p>
                  <p className="mt-1 text-lg font-medium text-foreground">
                    {formatBytesToMB(
                      Number.isFinite(memory?.externalBytes)
                        ? memory.externalBytes / (1024 * 1024)
                        : NaN
                    )}
                  </p>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-foreground">
                    JavaScript heap usage
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-foreground">
                    {heapUsage.toFixed(1)}%
                  </span>
                </div>

                <div
                  className="h-2.5 overflow-hidden rounded-full bg-surface"
                  role="progressbar"
                  aria-label="JavaScript heap usage"
                  aria-valuenow={heapUsage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-500"
                    style={{ width: `${heapUsage}%` }}
                  />
                </div>

                <p className="mt-2 text-xs text-muted">
                  Percentage of allocated JavaScript heap currently used. This
                  is not total machine RAM usage.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <section>
        <SectionHeading
          title="Endpoint activity"
          description="Top endpoints aggregated from the latest recorded request sample."
          icon={Terminal}
        />

        <Card>
          <CardContent className="p-0">
            {endpointStats.length === 0 ? (
              <div className="p-5">
                <EmptyState message="No API requests recorded yet." />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-surface/60 text-xs text-muted">
                      <th className="px-5 py-3 font-medium">Endpoint</th>
                      <th className="px-5 py-3 font-medium">Requests</th>
                      <th className="px-5 py-3 font-medium">Failures</th>
                      <th className="px-5 py-3 font-medium">Avg. response</th>
                    </tr>
                  </thead>

                  <tbody>
                    {endpointStats.map((item) => (
                      <tr
                        key={`${item.method}-${item.path}`}
                        className="border-b border-border last:border-0"
                      >
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <Badge variant="info">{item.method}</Badge>
                            <span className="max-w-[320px] truncate font-mono text-xs text-foreground">
                              {item.path}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3 tabular-nums text-foreground">
                          {item.count}
                        </td>
                        <td className="px-5 py-3 tabular-nums">
                          <span
                            className={
                              item.failures > 0
                                ? "font-medium text-red-500"
                                : "text-muted"
                            }
                          >
                            {item.failures}
                          </span>
                        </td>
                        <td className="px-5 py-3 tabular-nums text-foreground">
                          {formatResponseTime(item.averageResponseTime)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <p className="mt-2 text-xs text-muted">
          Endpoint activity is aggregated from the backend&apos;s most recent
          recorded requests, not a complete historical analytics database.
        </p>
      </section>

      <section>
        <SectionHeading
          title="Recent server errors"
          description={`${errorData?.totalRecorded || 0} errors recorded since backend startup.`}
          icon={AlertTriangle}
        />

        <Card>
          <CardContent className="p-0">
            {recentErrors.length === 0 ? (
              <div className="p-5">
                <EmptyState message="No server errors recorded since backend startup." />
              </div>
            ) : (
              <div className="divide-y divide-border">
                {recentErrors.map((error, index) => (
                  <div
                    key={`${error.timestamp}-${error.method}-${error.path}-${index}`}
                    className="space-y-2 p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="error">
                        HTTP {error.statusCode}
                      </Badge>
                      <Badge variant="info">{error.method}</Badge>
                      <span className="break-all font-mono text-xs text-foreground">
                        {error.path}
                      </span>
                    </div>

                    <p className="break-words text-sm text-foreground">
                      {error.message || "No error message provided."}
                    </p>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                      <span>{formatTimestamp(error.timestamp)}</span>
                      <span>
                        Response: {formatResponseTime(error.responseTime)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <div className="flex items-start gap-3 rounded-xl border border-border bg-surface/40 p-4">
        <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
        <p className="text-xs leading-relaxed text-muted">
          Monitoring statistics are held in backend memory and reset whenever
          the backend process restarts. The recent request and error lists are
          capped by the backend; this dashboard is for operational visibility,
          not persistent audit logging.
        </p>
      </div>
    </div>
  );
}
