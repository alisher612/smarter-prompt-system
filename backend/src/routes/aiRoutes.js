import { Router } from "express";

import aiController from "../controllers/aiController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import validate from "../middleware/validateMiddleware.js";
import enforceMaxPromptLength from "../middleware/enforceMaxPromptLength.js";

import { generatePromptSchema } from "../validators/aiValidator.js";

const router = Router();

router.use(authMiddleware.protect);

router.post(
  "/generate",
  enforceMaxPromptLength("prompt"),
  validate(generatePromptSchema),
  aiController.generate
);

export default router;
