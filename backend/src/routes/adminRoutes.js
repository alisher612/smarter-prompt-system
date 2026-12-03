
import { Router } from "express";

import adminController from "../controllers/adminController.js";
import systemMonitoringRoutes from "./systemMonitoringRoutes.js";
import adminSettingsRoutes from "./adminSettingsRoutes.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = Router();

// All Admin routes require authentication and administrator privileges.
router.use(authMiddleware.protect);
router.use(authMiddleware.authorizeRoles("admin"));

// System monitoring
router.use("/system", systemMonitoringRoutes);
router.use("/settings", adminSettingsRoutes);

// Platform overview.
router.get(
  "/overview",
  adminController.getOverview
);

// Platform analytics.
router.get(
  "/analytics/users",
  adminController.getUserAnalytics
);

router.get(
  "/analytics/prompts",
  adminController.getPromptAnalytics
);

router.get(
  "/analytics/templates",
  adminController.getTemplateAnalytics
);

// User management.
router.get(
  "/users",
  adminController.getUsers
);

router.get(
  "/users/:userId",
  adminController.getUserById
);

router.patch(
  "/users/:userId/status",
  adminController.updateUserStatus
);

router.patch(
  "/users/:userId/role",
  adminController.updateUserRole
);

// Platform-wide prompt management.
router.get(
  "/prompts",
  adminController.getPrompts
);

router.get(
  "/prompts/:promptId",
  adminController.getPromptById
);

router.delete(
  "/prompts/:promptId",
  adminController.deletePrompt
);

export default router;
