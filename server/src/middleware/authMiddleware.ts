
import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import type { RowDataPacket } from "mysql2";

import { pool } from "../config/db.js";

export type AdminRole =
  | "Owner"
  | "Manager"
  | "Cashier"
  | "Support";

export interface AdminPrincipal {
  id: number;
  full_name: string;
  email: string;
  role: AdminRole;
}

interface AdminRow extends RowDataPacket, AdminPrincipal {
  is_active: number;
}

const COOKIE_NAME = "wifipro_session";

export const requireAuth: RequestHandler = async (
  req,
  res,
  next
) => {
  const token = req.cookies?.[COOKIE_NAME];

  if (typeof token !== "string") {
    res.status(401).json({
      success: false,
      message: "Authentication required",
    });
    return;
  }

  try {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is not configured");
    }

    const decoded = jwt.verify(token, secret, {
      algorithms: ["HS256"],
      issuer: "wifipro-api",
      audience: "wifipro-admin",
    });

    if (
      typeof decoded === "string" ||
      typeof decoded.sub !== "string" ||
      !/^[1-9]\d*$/.test(decoded.sub)
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid session",
      });
      return;
    }

    const adminId = Number(decoded.sub);

    if (!Number.isSafeInteger(adminId)) {
      res.status(401).json({
        success: false,
        message: "Invalid session",
      });
      return;
    }

    const [rows] = await pool.execute<AdminRow[]>(
      `SELECT id, full_name, email, role, is_active
       FROM admin_users
       WHERE id = ?`,
      [adminId]
    );

    const admin = rows[0];

    if (!admin || !admin.is_active) {
      res.status(401).json({
        success: false,
        message: "Session is no longer valid",
      });
      return;
    }

    res.locals.admin = {
      id: admin.id,
      full_name: admin.full_name,
      email: admin.email,
      role: admin.role,
    } satisfies AdminPrincipal;

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({
        success: false,
        message: "Invalid or expired session",
      });
      return;
    }

    console.error("Authentication failed:", error);

    res.status(503).json({
      success: false,
      message: "Authentication service unavailable",
    });
  }
};

export function requireRole(
  ...allowedRoles: AdminRole[]
): RequestHandler {
  return (_req, res, next) => {
    const admin = res.locals.admin as
      | AdminPrincipal
      | undefined;

    if (!admin) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    if (!allowedRoles.includes(admin.role)) {
      res.status(403).json({
        success: false,
        message: "Insufficient permissions",
      });
      return;
    }

    next();
  };
}
