import { Router } from "express";

import promptComparisonController from "../controllers/promptComparisonController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import validate from "../middleware/validateMiddleware.js";
import enforceMaxPromptLength from "../middleware/enforceMaxPromptLength.js";

import {
  comparePromptsSchema,
} from "../validators/promptComparisonValidator.js";

const router = Router();

router.use(authMiddleware.protect);

router.post(
  "/run",
  enforceMaxPromptLength("originalPrompt", "optimizedPrompt"),
  validate(comparePromptsSchema),
  promptComparisonController.comparePrompts
);

export default router;
