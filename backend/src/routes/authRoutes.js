
import { Router } from "express";

import authController from "../controllers/authController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import validate from "../middleware/validateMiddleware.js";

import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
} from "../validators/authValidator.js";

const router = Router();

// Public authentication routes
router.post(
  "/register",
  validate(registerSchema),
  authController.register
);

router.post(
  "/login",
  validate(loginSchema),
  authController.login
);

router.post(
  "/logout",
  authController.logout
);

// Protected authentication routes
router.get(
  "/me",
  authMiddleware.protect,
  authController.getMe
);

router.patch(
  "/profile",
  authMiddleware.protect,
  validate(updateProfileSchema),
  authController.updateProfile
);

router.patch(
  "/change-password",
  authMiddleware.protect,
  validate(changePasswordSchema),
  authController.changePassword
);

export default router;
