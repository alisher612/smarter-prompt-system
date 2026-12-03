
import "dotenv/config";

const requiredEnvVariables = [
  "MONGODB_URI",
  "JWT_SECRET",
  "GEMINI_API_KEY",
];

for (const variable of requiredEnvVariables) {
  if (!process.env[variable]) {
    throw new Error(
      `Missing required environment variable: ${variable}`
    );
  }
}

if (process.env.JWT_SECRET.length < 32) {
  throw new Error(
    "JWT_SECRET must contain at least 32 characters."
  );
}

const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT) || 5000,

  FRONTEND_URL:
    process.env.FRONTEND_URL || "http://localhost:3000",

  MONGODB_URI: process.env.MONGODB_URI,

  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",

  // Gemini AI configuration
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  GEMINI_MODEL:
    process.env.GEMINI_MODEL || "gemini-2.5-flash",
};

export default env;
