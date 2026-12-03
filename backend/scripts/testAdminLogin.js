
import mongoose from "mongoose";

import env from "../src/config/env.js";
import authService from "../src/services/authService.js";

const testAdminLogin = async () => {
  try {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      throw new Error("Admin credentials are missing from .env.");
    }

    await mongoose.connect(env.MONGODB_URI);

    console.log("Connected to MongoDB.");

    const result = await authService.loginUser({
      email,
      password,
    });

    console.log("\nBackend login successful!");
    console.log("User:", {
      name: result.user.name,
      email: result.user.email,
      role: result.user.role,
    });

    console.log(
      "Access token generated:",
      Boolean(result.accessToken)
    );
  } catch (error) {
    console.error("\nBackend login test failed:");
    console.error("Status:", error.statusCode || error.status || "N/A");
    console.error("Message:", error.message);

    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      console.log("\nMongoDB connection closed.");
    }
  }
};

testAdminLogin();
