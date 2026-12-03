import { Router } from "express";

import promptOptimizerController from "../controllers/promptOptimizerController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import validate from "../middleware/validateMiddleware.js";
import enforceMaxPromptLength from "../middleware/enforceMaxPromptLength.js";

import { optimizePromptSchema } from "../validators/promptOptimizerValidator.js";

const router = Router();

router.use(authMiddleware.protect);

router.post(
  "/optimize",
  enforceMaxPromptLength("originalPrompt"),
  validate(optimizePromptSchema),
  promptOptimizerController.optimizePrompt
);

export default router;
