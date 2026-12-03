import systemMonitoringService from "../services/systemMonitoringService.js";

import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

const getHealth = asyncHandler(async (req, res) => {
    const health = systemMonitoringService.getHealth();

    res.status(200).json(
        new ApiResponse(
            200,
            health,
            "System health retrieved successfully."
        )
    );
});

const getMetrics = asyncHandler(async (req, res) => {
    const metrics = systemMonitoringService.getMetrics();

    res.status(200).json(
        new ApiResponse(
            200,
            metrics,
            "System metrics retrieved successfully."
        )
    );
});

const getApiStats = asyncHandler(async (req, res) => {
    const stats = systemMonitoringService.getApiStats();

    res.status(200).json(
        new ApiResponse(
            200,
            stats,
            "API statistics retrieved successfully."
        )
    );
});

const getRecentErrors = asyncHandler(async (req, res) => {
    const errors = systemMonitoringService.getRecentErrors();

    res.status(200).json(
        new ApiResponse(
            200,
            errors,
            "Recent system errors retrieved successfully."
        )
    );
});

const systemMonitoringController = {
    getHealth,
    getMetrics,
    getApiStats,
    getRecentErrors,
};

export default systemMonitoringController;
