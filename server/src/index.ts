
import "dotenv/config";

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import {
  pool,
  testDatabaseConnection,
} from "./config/db.js";

import customerRoutes from "./routes/customerRoutes.js";
import authRoutes from "./routes/authRoutes.js";

const app = express();
const PORT = Number(process.env.PORT ?? 5000);

app.disable("x-powered-by");

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL ?? "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

// Public health endpoints
app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "Welcome to WiFiPro Backend",
    endpoints: [
      "/api/health",
      "/api/health/db",
      "/api/auth/login",
      "/api/auth/me",
      "/api/auth/logout",
      "/api/customers",
    ],
  });
});

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    message: "WiFiPro API is running",
  });
});

app.get("/api/health/db", async (_req, res) => {
  try {
    await pool.query("SELECT 1");

    res.json({
      success: true,
      database: "connected",
    });
  } catch (error) {
    console.error("Database health check failed:", error);

    res.status(503).json({
      success: false,
      database: "unavailable",
    });
  }
});

// Authentication endpoints
app.use("/api/auth", authRoutes);

// Protected customer endpoints
app.use("/api/customers", customerRoutes);

// Unknown routes
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

async function startServer() {
  try {
    if (
      !process.env.JWT_SECRET ||
      process.env.JWT_SECRET.length < 32
    ) {
      throw new Error(
        "JWT_SECRET must contain at least 32 characters"
      );
    }

    await testDatabaseConnection();

    app.listen(PORT, "127.0.0.1", () => {
      console.log(
        `WiFiPro API running at http://127.0.0.1:${PORT}`
      );
    });
  } catch (error) {
    console.error("Unable to start WiFiPro API:", error);
    process.exitCode = 1;
    await pool.end();
  }
}

void startServer();
