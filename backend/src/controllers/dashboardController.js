
import dashboardService from "../services/dashboardService.js";

import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

// Retrieve dashboard overview statistics.
const getOverview = asyncHandler(async (req, res) => {
  const overview = await dashboardService.getOverview(
    req.user.userId
  );

  res.status(200).json(
    new ApiResponse(
      200,
      { overview },
      "Dashboard overview retrieved successfully."
    )
  );
});

// Retrieve prompt category distribution.
const getCategoryBreakdown = asyncHandler(async (req, res) => {
  const categories =
    await dashboardService.getCategoryBreakdown(
      req.user.userId
    );

  res.status(200).json(
    new ApiResponse(
      200,
      { categories },
      "Dashboard category breakdown retrieved successfully."
    )
  );
});

// Retrieve recently updated prompts.
const getRecentPrompts = asyncHandler(async (req, res) => {
  const prompts = await dashboardService.getRecentPrompts(
    req.user.userId
  );

  res.status(200).json(
    new ApiResponse(
      200,
      { prompts },
      "Recent prompts retrieved successfully."
    )
  );
});

// Retrieve recent prompt-version activity.
const getRecentActivity = asyncHandler(async (req, res) => {
  const activities =
    await dashboardService.getRecentActivity(
      req.user.userId
    );

  res.status(200).json(
    new ApiResponse(
      200,
      { activities },
      "Recent dashboard activity retrieved successfully."
    )
  );
});

const dashboardController = {
  getOverview,
  getCategoryBreakdown,
  getRecentPrompts,
  getRecentActivity,
};

export default dashboardController;
