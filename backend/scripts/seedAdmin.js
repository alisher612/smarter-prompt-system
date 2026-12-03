
import mongoose from "mongoose";

import env from "../src/config/env.js";
import User from "../src/models/User.js";
import { USER_ROLES } from "../src/constants/app.constants.js";

const seedAdmin = async () => {
  try {
    // Read credentials from backend .env
    const name = process.env.ADMIN_NAME?.trim();
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    // Validate required credentials
    if (!name || !email || !password) {
      throw new Error(
        "Missing ADMIN_NAME, ADMIN_EMAIL, or ADMIN_PASSWORD in .env."
      );
    }

    if (name.length < 2 || name.length > 60) {
      throw new Error("ADMIN_NAME must contain between 2 and 60 characters.");
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email) || email.length > 254) {
      throw new Error("ADMIN_EMAIL must be a valid email address.");
    }

    if (password.length < 12) {
      throw new Error("ADMIN_PASSWORD must contain at least 12 characters.");
    }

    // Connect to MongoDB
    await mongoose.connect(env.MONGODB_URI);

    console.log("Connected to MongoDB.");

    // Prevent creating another administrator accidentally
    const existingAdmin = await User.findOne({
      role: USER_ROLES.ADMIN,
    }).select("_id");

    if (existingAdmin) {
      throw new Error(
        "An administrator already exists. Admin seeding has been stopped."
      );
    }

    // Prevent duplicate email registration
    const existingUser = await User.findOne({ email }).select("_id");

    if (existingUser) {
      throw new Error(
        "A user with this email already exists. Admin seeding has been stopped."
      );
    }

    // Create administrator (User model hashes the password automatically)
    const admin = await User.create({
      name,
      email,
      password,
      role: USER_ROLES.ADMIN,
      isActive: true,
    });

    console.log("\nAdministrator created successfully.");
    console.log(`Name: ${admin.name}`);
    console.log(`Email: ${admin.email}`);
    console.log(`Role: ${admin.role}`);
    console.log("Password: [not displayed]");
  } catch (error) {
    console.error("\nAdmin seeding failed:");
    console.error(error.message);

    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      console.log("\nMongoDB connection closed.");
    }
  }
};

seedAdmin();
