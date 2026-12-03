import { Router } from "express";

import adminSettingsController from "../controllers/adminSettingsController.js";

const router = Router();

router.get(
    "/",
    adminSettingsController.getSettings
);

router.patch(
    "/",
    adminSettingsController.updateSettings
);

export default router;
