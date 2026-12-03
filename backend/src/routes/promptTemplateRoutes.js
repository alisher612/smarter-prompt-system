import { Router } from "express";

import promptTemplateController from "../controllers/promptTemplateController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import validate from "../middleware/validateMiddleware.js";
import enforceMaxPromptLength from "../middleware/enforceMaxPromptLength.js";

import {
  createPromptTemplateSchema,
  updatePromptTemplateSchema,
} from "../validators/promptTemplateValidator.js";

import { USER_ROLES } from "../constants/app.constants.js";

const router = Router();

router.use(authMiddleware.protect);

router.get("/", promptTemplateController.getTemplates);

router.post(
  "/",
  authMiddleware.authorizeRoles(USER_ROLES.ADMIN),
  enforceMaxPromptLength("promptTemplate"),
  validate(createPromptTemplateSchema),
  promptTemplateController.createTemplate
);

router.post("/:slug/use", promptTemplateController.useTemplate);

router.patch(
  "/:slug",
  authMiddleware.authorizeRoles(USER_ROLES.ADMIN),
  enforceMaxPromptLength("promptTemplate"),
  validate(updatePromptTemplateSchema),
  promptTemplateController.updateTemplate
);

router.delete(
  "/:slug",
  authMiddleware.authorizeRoles(USER_ROLES.ADMIN),
  promptTemplateController.deleteTemplate
);

router.get("/:slug", promptTemplateController.getTemplateBySlug);

export default router;
