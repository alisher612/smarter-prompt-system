
import { Router } from "express";

import dashboardController from "../controllers/dashboardController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = Router();

// All dashboard endpoints require authentication.
router.use(authMiddleware.protect);

router.get("/overview", dashboardController.getOverview);
router.get("/categories", dashboardController.getCategoryBreakdown);
router.get("/recent-prompts", dashboardController.getRecentPrompts);
router.get("/activity", dashboardController.getRecentActivity);

export default router;
