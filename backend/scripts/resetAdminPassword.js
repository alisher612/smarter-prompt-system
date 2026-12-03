
import mongoose from "mongoose";

import env from "../src/config/env.js";
import User from "../src/models/User.js";
import { USER_ROLES } from "../src/constants/app.constants.js";

const resetAdminPassword = async () => {
  try {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      throw new Error(
        "ADMIN_EMAIL or ADMIN_PASSWORD is missing from .env."
      );
    }

    if (password.length < 12) {
      throw new Error(
        "ADMIN_PASSWORD must contain at least 12 characters."
      );
    }

    await mongoose.connect(env.MONGODB_URI);

    console.log("Connected to MongoDB.");

    const admin = await User.findOne({
      email,
      role: USER_ROLES.ADMIN,
    });

    if (!admin) {
      throw new Error(
        "No administrator found with the configured ADMIN_EMAIL."
      );
    }

    if (!admin.isActive) {
      throw new Error(
        "The administrator account is inactive. Password was not changed."
      );
    }

    // The User model's pre-save hook hashes this password.
    admin.password = password;

    await admin.save();

    console.log("\nAdministrator password reset successfully.");
    console.log(`Email: ${admin.email}`);
    console.log(`Role: ${admin.role}`);
    console.log("Password: [not displayed]");
  } catch (error) {
    console.error("\nAdmin password reset failed:");
    console.error(error.message);

    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      console.log("\nMongoDB connection closed.");
    }
  }
};

resetAdminPassword();
