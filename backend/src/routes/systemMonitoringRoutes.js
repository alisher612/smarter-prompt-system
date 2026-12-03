import { Router } from "express";

import systemMonitoringController from "../controllers/systemMonitoringController.js";

const router = Router();

router.get("/health", systemMonitoringController.getHealth);
router.get("/metrics", systemMonitoringController.getMetrics);
router.get("/api-stats", systemMonitoringController.getApiStats);
router.get("/errors", systemMonitoringController.getRecentErrors);

export default router;
