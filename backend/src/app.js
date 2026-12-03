
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/authRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import promptBuilderRoutes from "./routes/promptBuilderRoutes.js";
import promptOptimizerRoutes from "./routes/promptOptimizerRoutes.js";
import promptComparisonRoutes from "./routes/promptComparisonRoutes.js";
import promptTemplateRoutes from "./routes/promptTemplateRoutes.js";
import promptLibraryRoutes from "./routes/promptLibraryRoutes.js";
import collectionRoutes from "./routes/collectionRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";

import errorMiddleware from "./middleware/errorMiddleware.js";
import ApiError from "./utils/ApiError.js";
import env from "./config/env.js";
import systemMonitoringMiddleware from "./middleware/systemMonitoringMiddleware.js";

const app = express();
app.set("trust proxy", 1);

// Security middleware
app.use(helmet());

// Cross-origin configuration
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  })
);

// Request parsing
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// Cookie parsing
app.use(cookieParser());

// General API rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: "Too many requests. Please try again later.",
    });
  },
});

app.use("/api", apiLimiter);

// System monitoring
app.use(systemMonitoringMiddleware);

// Health-check endpoint
app.get("/api/v1/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Smarter Prompt System API is running.",
    timestamp: new Date().toISOString(),
  });
});

// Authentication routes
app.use("/api/v1/auth", authRoutes);

// AI routes
app.use("/api/v1/ai", aiRoutes);

// Prompt Builder routes
app.use("/api/v1/prompts", promptBuilderRoutes);

// Prompt Optimizer routes
app.use("/api/v1/prompts", promptOptimizerRoutes);

// Prompt Comparison routes
app.use("/api/v1/comparisons", promptComparisonRoutes);

// Prompt Template routes
app.use("/api/v1/templates", promptTemplateRoutes);

// Prompt Library routes
app.use("/api/v1/library", promptLibraryRoutes);

// Collection routes
app.use("/api/v1/collections", collectionRoutes);

// Dashboard routes
app.use("/api/v1/dashboard", dashboardRoutes);

// Admin Dashboard routes
app.use("/api/v1/admin", adminRoutes);


// Handle unknown API routes
app.use("/api", (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.originalUrl}`));
});

// Centralized error handling (must be registered last)
app.use(errorMiddleware);

export default app;
