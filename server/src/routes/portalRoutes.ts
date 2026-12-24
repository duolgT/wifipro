import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { pool } from "../config/db.js";
import { object, phone, redeemVoucher, text, rows } from "../services/operations.js";
import { handleSandboxCallback } from "../services/daraja.js";
export const portal = Router();
portal.get("/packages", async (_req, res) => {
  const data = await rows(
    pool,
    "SELECT id,name,type,price,duration_hours durationHours,data_limit_gb dataLimitGB,download_mbps downloadMbps,upload_mbps uploadMbps,device_limit deviceLimit FROM wifi_packages WHERE active=TRUE ORDER BY price",
  );
  res.json({ success: true, data });
});
portal.post(
  "/redeem",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  }),
  async (req, res) => {
    const b = object(req.body);
    const data = await redeemVoucher({ code: text(b.code, 64).toUpperCase() }, undefined, {
      name: text(b.name, 150),
      phone: phone(b.phone),
    });
    res.json({ success: true, data });
  },
);
export const provider = Router();
provider.post("/callback/:token", async (req, res) => {
  await handleSandboxCallback(req.params.token, req.body);
  res.json({ ResultCode: 0, ResultDesc: "Accepted" });
});
