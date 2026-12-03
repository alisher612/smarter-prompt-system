
import mongoose from "mongoose";

import env from "../src/config/env.js";
import User from "../src/models/User.js";
import { USER_ROLES } from "../src/constants/app.constants.js";

const verifyAdminPassword = async () => {
  try {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      throw new Error("Admin credentials are missing from .env.");
    }

    await mongoose.connect(env.MONGODB_URI);

    console.log("Connected to MongoDB.");

    const admin = await User.findOne({
      email,
      role: USER_ROLES.ADMIN,
    }).select("+password");

    if (!admin) {
      console.log("Admin account: NOT FOUND");
      return;
    }

    const passwordMatches = await admin.comparePassword(password);

    console.log("\nAdmin verification:");
    console.log("Email:", admin.email);
    console.log("Role:", admin.role);
    console.log("Active:", admin.isActive);
    console.log("Password matches .env:", passwordMatches);
  } catch (error) {
    console.error("Verification failed:", error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      console.log("\nMongoDB connection closed.");
    }
  }
};

verifyAdminPassword();
