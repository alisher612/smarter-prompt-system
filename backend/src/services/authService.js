import jwt from "jsonwebtoken";

import User from "../models/User.js";
import env from "../config/env.js";
import ApiError from "../utils/ApiError.js";
import { USER_ROLES } from "../constants/app.constants.js";
import adminSettingsService from "./adminSettingsService.js";

const generateAccessToken = (userId) => {
  return jwt.sign(
    { userId },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
};

const getSafeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatar: user.avatar,
});

const registerUser = async ({ name, email, password }) => {
  // Check whether public registration is enabled.
  const settings = await adminSettingsService.getSettings();

  if (!settings.registrationEnabled) {
    throw new ApiError(
      403,
      "New user registration is currently disabled."
    );
  }

  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await User.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    throw new ApiError(409, "Email is already registered.");
  }

  const user = await User.create({
    name,
    email: normalizedEmail,
    password,
    role: USER_ROLES.USER,
  });

  const accessToken = generateAccessToken(user._id.toString());

  return {
    user: getSafeUser(user),
    accessToken,
  };
};

const loginUser = async ({ email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({
    email: normalizedEmail,
  }).select("+password");

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, "Invalid email or password.");
  }

  if (!user.isActive) {
    throw new ApiError(403, "Your account has been deactivated.");
  }

  const accessToken = generateAccessToken(user._id.toString());

  return {
    user: getSafeUser(user),
    accessToken,
  };
};

const getCurrentUser = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new ApiError(404, "User not found.");
  }

  if (!user.isActive) {
    throw new ApiError(403, "Your account has been deactivated.");
  }

  return getSafeUser(user);
};

const updateProfile = async (userId, profileData) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new ApiError(404, "User not found.");
  }

  if (!user.isActive) {
    throw new ApiError(403, "Your account has been deactivated.");
  }

  if (profileData.name !== undefined) {
    user.name = profileData.name;
  }

  if (profileData.avatar !== undefined) {
    user.avatar = profileData.avatar;
  }

  await user.save();

  return getSafeUser(user);
};

const changePassword = async (
  userId,
  currentPassword,
  newPassword
) => {
  const user = await User.findById(userId).select("+password");

  if (!user) {
    throw new ApiError(404, "User not found.");
  }

  if (!user.isActive) {
    throw new ApiError(403, "Your account has been deactivated.");
  }

  const isPasswordCorrect = await user.comparePassword(
    currentPassword
  );

  if (!isPasswordCorrect) {
    throw new ApiError(401, "Current password is incorrect.");
  }

  if (currentPassword === newPassword) {
    throw new ApiError(
      400,
      "New password must be different from the current password."
    );
  }

  user.password = newPassword;

  await user.save();

  return {
    message: "Password changed successfully.",
  };
};

const authService = {
  registerUser,
  loginUser,
  getCurrentUser,
  updateProfile,
  changePassword,
};

export default authService;
