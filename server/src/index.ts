import "dotenv/config";

import express from "express";
import path from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { initializeSchema } from "./config/schema.js";
import operationsRoutes from "./routes/operationsRoutes.js";
import { portal, provider } from "./routes/portalRoutes.js";
import { HttpError } from "./services/operations.js";
import cors from "cors";
import cookieParser from "cookie-parser";

import { pool, testDatabaseConnection } from "./config/db.js";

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
  }),
);

app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use((req, res, next) => {
  const origin = req.get("origin");
  if (
    !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
    origin &&
    origin !== (process.env.CLIENT_URL ?? "http://localhost:5173")
  ) {
    res.status(403).json({ success: false, message: "Origin not allowed" });
    return;
  }
  next();
});

// Public health endpoints
app.get("/api", (_req, res) => {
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

app.use("/api/operations", operationsRoutes);
app.use("/api/portal", portal);
app.use("/api/provider", provider);

// Optional production frontend. Unknown API paths still return JSON 404.
const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../dist");
if (existsSync(path.join(frontend, "index.html"))) {
  app.use(express.static(frontend));
  app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => res.sendFile(path.join(frontend, "index.html")));
}

// Unknown routes
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

app.use(
  (error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    void _next;
    if (error instanceof HttpError) {
      res.status(error.status).json({ success: false, message: error.message });
      return;
    }
    if (error && typeof error === "object" && "code" in error && error.code === "ER_DUP_ENTRY") {
      res.status(409).json({ success: false, message: "This record or reference already exists" });
      return;
    }
    if (error instanceof SyntaxError && "status" in error) {
      res.status(400).json({ success: false, message: "Invalid JSON" });
      return;
    }
    console.error("Request failed", error instanceof Error ? error.message : "unknown error");
    res.status(500).json({ success: false, message: "Unable to complete request" });
  },
);
async function startServer() {
  try {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      throw new Error("JWT_SECRET must contain at least 32 characters");
    }

    await testDatabaseConnection();
    await initializeSchema();

    app.listen(PORT, process.env.HOST ?? "127.0.0.1", () => {
      console.log(`WiFiPro API running at http://127.0.0.1:${PORT}`);
    });
  } catch (error) {
    console.error("Unable to start WiFiPro API:", error);
    process.exitCode = 1;
    await pool.end();
  }
}

void startServer();
