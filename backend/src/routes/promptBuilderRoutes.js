
import { Router } from "express";

import promptBuilderController from "../controllers/promptBuilderController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import validate from "../middleware/validateMiddleware.js";

import { buildPromptSchema } from "../validators/promptBuilderValidator.js";

const router = Router();

// All Prompt Builder routes require authentication.
router.use(authMiddleware.protect);

// Generate a structured prompt from user requirements.
router.post(
  "/build",
  validate(buildPromptSchema),
  promptBuilderController.buildPrompt
);

export default router;
