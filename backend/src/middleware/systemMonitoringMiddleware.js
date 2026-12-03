import systemMonitoringService from "../services/systemMonitoringService.js";

const systemMonitoringMiddleware = (req, res, next) => {
    if (!req.originalUrl.startsWith("/api/")) {
        return next();
    }

    const startTime = process.hrtime.bigint();

    res.on("finish", () => {
        const endTime = process.hrtime.bigint();

        const responseTime =
            Number(endTime - startTime) / 1_000_000;

        systemMonitoringService.recordApiRequest({
            method: req.method,
            path: req.originalUrl,
            statusCode: res.statusCode,
            responseTime,
        });
    });

    next();
};

export default systemMonitoringMiddleware;
