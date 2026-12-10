
import { Router } from "express";
import type { RowDataPacket } from "mysql2";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { rateLimit } from "express-rate-limit";

import { pool } from "../config/db.js";
import {
  requireAuth,
  type AdminPrincipal,
  type AdminRole,
} from "../middleware/authMiddleware.js";

interface AdminRow extends RowDataPacket {
  id: number;
  full_name: string;
  email: string;
  password_hash: string;
  role: AdminRole;
  is_active: number;
}

const router = Router();
const COOKIE_NAME = "wifipro_session";
const SESSION_MS = 2 * 60 * 60 * 1000;

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Try again later.",
  },
});

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/api",
  };
}

// POST /api/auth/login
router.post("/login", loginLimiter, async (req, res) => {
  const { email, password } = req.body ?? {};

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    email.length > 255 ||
    !password ||
    password.length > 1024
  ) {
    res.status(400).json({
      success: false,
      message: "Enter a valid email and password",
    });
    return;
  }

  try {
    const [rows] = await pool.execute<AdminRow[]>(
      `SELECT id, full_name, email, password_hash,
              role, is_active
       FROM admin_users
       WHERE email = ?`,
      [email.trim().toLowerCase()]
    );

    const user = rows[0];

    const validPassword = user
      ? await bcrypt.compare(password, user.password_hash)
      : false;

    if (!user || !validPassword || !user.is_active) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
      return;
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is missing");
    }

    const token = jwt.sign(
      {},
      secret,
      {
        algorithm: "HS256",
        subject: String(user.id),
        expiresIn: "2h",
        issuer: "wifipro-api",
        audience: "wifipro-admin",
      }
    );

    res.cookie(COOKIE_NAME, token, {
      ...cookieOptions(),
      maxAge: SESSION_MS,
    });

    const admin: AdminPrincipal = {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
    };

    res.json({
      success: true,
      message: "Login successful",
      data: admin,
    });
  } catch (error) {
    console.error("Login failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to complete login",
    });
  }
});

// GET /api/auth/me
router.get("/me", requireAuth, (_req, res) => {
  res.json({
    success: true,
    data: res.locals.admin as AdminPrincipal,
  });
});

// POST /api/auth/logout
router.post("/logout", (_req, res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions());

  res.json({
    success: true,
    message: "Logged out successfully",
  });
});

export default router;
