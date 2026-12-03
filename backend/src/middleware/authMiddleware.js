
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import User from "../models/User.js";
import env from "../config/env.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import adminSettingsService from "../services/adminSettingsService.js";

const protect = asyncHandler(async (req, res, next) => {
  // 1. Read JWT from HTTP-only cookie
  const token = req.cookies?.accessToken;

  if (!token) {
    throw new ApiError(401, "Authentication required. Please log in.");
  }

  // 2. Verify JWT signature and expiration
  let decodedToken;

  try {
    decodedToken = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    throw new ApiError(401, "Invalid or expired authentication token.");
  }

  // 3. Validate the user ID inside the token
  if (
    typeof decodedToken.userId !== "string" ||
    !mongoose.Types.ObjectId.isValid(decodedToken.userId)
  ) {
    throw new ApiError(401, "Invalid authentication token.");
  }

  // 4. Retrieve the authenticated user
  const user = await User.findById(decodedToken.userId);

  if (!user) {
    throw new ApiError(401, "Authentication account not found.");
  }

  // 5. Reject deactivated accounts
  if (!user.isActive) {
    throw new ApiError(401, "Your account has been deactivated.");
  }

  // 6. Enforce platform maintenance mode for regular users
  const settings = await adminSettingsService.getSettings();

  if (settings.maintenanceMode && user.role !== "admin") {
    throw new ApiError(
      503,
      "The platform is currently under maintenance. Please try again later."
    );
  }

  // 7. Attach authenticated identity to the request
  req.user = {
    userId: user._id.toString(),
    role: user.role,
  };

  next();
});

// Role-based authorization
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(
        new ApiError(401, "Authentication required.")
      );
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(403, "You are not authorized to access this resource.")
      );
    }

    next();
  };
};

const authMiddleware = {
  protect,
  authorizeRoles,
};

export default authMiddleware;
