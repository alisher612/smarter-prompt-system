import mongoose from "mongoose";
import env from "../config/env.js";

const MAX_RECENT_REQUESTS = 100;
const MAX_RECENT_ERRORS = 50;

const startedAt = new Date();

const metrics = {
    totalRequests: 0,
    statusCodes: {},
    totalResponseTime: 0,
    minResponseTime: null,
    maxResponseTime: 0,
    recentRequests: [],
    recentErrors: [],
};

const normalizeRoute = (url = "") => {
    const pathname = url.split("?")[0];

    return pathname
        .split("/")
        .map((segment) => {
            if (/^[a-f\d]{24}$/i.test(segment)) return ":id";
            if (/^\d+$/.test(segment)) return ":id";
            return segment;
        })
        .join("/");
};

const recordApiRequest = ({
    method,
    path,
    statusCode,
    responseTime,
}) => {
    const request = {
        method,
        path: normalizeRoute(path),
        statusCode,
        responseTime: Number(responseTime.toFixed(2)),
        timestamp: new Date(),
    };

    metrics.totalRequests += 1;
    metrics.statusCodes[statusCode] =
        (metrics.statusCodes[statusCode] || 0) + 1;

    metrics.totalResponseTime += responseTime;

    metrics.minResponseTime =
        metrics.minResponseTime === null
            ? responseTime
            : Math.min(metrics.minResponseTime, responseTime);

    metrics.maxResponseTime = Math.max(
        metrics.maxResponseTime,
        responseTime
    );

    metrics.recentRequests.unshift(request);

    if (metrics.recentRequests.length > MAX_RECENT_REQUESTS) {
        metrics.recentRequests.pop();
    }

    if (statusCode >= 500) {
        metrics.recentErrors.unshift({
            ...request,
            message: `HTTP ${statusCode} server error`,
        });

        if (metrics.recentErrors.length > MAX_RECENT_ERRORS) {
            metrics.recentErrors.pop();
        }
    }
};

const getDatabaseStatus = () => {
    const states = {
        0: "disconnected",
        1: "connected",
        2: "connecting",
        3: "disconnecting",
    };

    return states[mongoose.connection.readyState] || "unknown";
};

const getHealth = () => {
    const database = getDatabaseStatus();
    const geminiConfigured = Boolean(env.GEMINI_API_KEY);

    return {
        status: database === "connected" ? "healthy" : "degraded",
        checkedAt: new Date(),
        uptime: process.uptime(),
        services: {
            api: {
                status: "running",
            },
            database: {
                status: database,
            },
            gemini: {
                status: geminiConfigured ? "configured" : "not_configured",
                model: env.GEMINI_MODEL,
                availabilityVerified: false,
            },
        },
    };
};

const getMetrics = () => {
    const memory = process.memoryUsage();

    return {
        server: {
            startedAt,
            uptimeSeconds: process.uptime(),
            nodeVersion: process.version,
            environment: env.NODE_ENV,
            platform: process.platform,
            processId: process.pid,
        },
        memory: {
            rssBytes: memory.rss,
            heapTotalBytes: memory.heapTotal,
            heapUsedBytes: memory.heapUsed,
            externalBytes: memory.external,
            arrayBuffersBytes: memory.arrayBuffers,
            rssMB: Number((memory.rss / 1024 / 1024).toFixed(2)),
            heapUsedMB: Number(
                (memory.heapUsed / 1024 / 1024).toFixed(2)
            ),
            heapUsagePercent: memory.heapTotal
                ? Number(
                    ((memory.heapUsed / memory.heapTotal) * 100).toFixed(2)
                )
                : 0,
        },
    };
};

const getApiStats = () => {
    const successfulRequests = Object.entries(metrics.statusCodes)
        .filter(([status]) => Number(status) >= 200 && Number(status) < 400)
        .reduce((total, [, count]) => total + count, 0);

    const failedRequests = Object.entries(metrics.statusCodes)
        .filter(([status]) => Number(status) >= 400)
        .reduce((total, [, count]) => total + count, 0);

    return {
        totalRequests: metrics.totalRequests,
        successfulRequests,
        failedRequests,
        statusCodes: { ...metrics.statusCodes },
        averageResponseTime: metrics.totalRequests
            ? Number(
                (metrics.totalResponseTime / metrics.totalRequests).toFixed(2)
            )
            : 0,
        minResponseTime: metrics.minResponseTime === null
            ? 0
            : Number(metrics.minResponseTime.toFixed(2)),
        maxResponseTime: Number(metrics.maxResponseTime.toFixed(2)),
        recentRequests: [...metrics.recentRequests],
        period: "Since backend process started",
    };
};

const getRecentErrors = () => ({
    totalRecorded: metrics.recentErrors.length,
    errors: [...metrics.recentErrors],
    period: "Since backend process started",
});

const systemMonitoringService = {
    recordApiRequest,
    getHealth,
    getMetrics,
    getApiStats,
    getRecentErrors,
};

export default systemMonitoringService;
