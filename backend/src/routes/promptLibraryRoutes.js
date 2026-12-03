import { Router } from "express";

import promptLibraryController from "../controllers/promptLibraryController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import validate from "../middleware/validateMiddleware.js";
import enforceMaxPromptLength from "../middleware/enforceMaxPromptLength.js";

import {
  createPromptSchema,
  updatePromptMetadataSchema,
  updatePromptContentSchema,
  updatePromptFavoriteSchema,
} from "../validators/promptValidator.js";

const router = Router();

router.use(authMiddleware.protect);

router.post(
  "/",
  enforceMaxPromptLength("content"),
  validate(createPromptSchema),
  promptLibraryController.createPrompt
);

router.get("/", promptLibraryController.getPrompts);

router.get(
  "/:promptId/versions",
  promptLibraryController.getPromptVersions
);

router.post(
  "/:promptId/restore",
  promptLibraryController.restorePromptVersion
);

router.patch(
  "/:promptId/content",
  enforceMaxPromptLength("content"),
  validate(updatePromptContentSchema),
  promptLibraryController.updatePromptContent
);

router.patch(
  "/:promptId/favorite",
  validate(updatePromptFavoriteSchema),
  promptLibraryController.updatePromptFavorite
);

router.patch(
  "/:promptId/metadata",
  validate(updatePromptMetadataSchema),
  promptLibraryController.updatePromptMetadata
);

router.get("/:promptId", promptLibraryController.getPromptById);

router.delete("/:promptId", promptLibraryController.deletePrompt);

export default router;