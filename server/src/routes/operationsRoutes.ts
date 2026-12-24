import { Router, type Response } from "express";
import { isIP } from "node:net";
import { pool } from "../config/db.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";
import {
  bool,
  checkout,
  choice,
  createVouchers,
  exec,
  fail,
  id,
  number,
  object,
  packageSQL,
  parsePackage,
  redeemVoucher,
  row,
  settle,
  snapshot,
  text,
  voidPayment,
} from "../services/operations.js";
import { routerStatus, disconnectRouterSession } from "../services/routeros.js";
import { initiateSandbox, sandboxQuery } from "../services/daraja.js";

const router = Router();
router.use(requireAuth);
const manage = requireRole("Owner", "Manager");
const bill = requireRole("Owner", "Manager", "Cashier");
const ok = (res: Response, data: unknown, status = 200) =>
  res.status(status).json({ success: true, data });
router.get("/snapshot", async (_req, res) => {
  const data = await snapshot();
  if (res.locals.admin.role === "Support")
    data.vouchers = data.vouchers.map((v) => ({ ...v, code: "[restricted]" }));
  ok(res, data);
});
router.post("/packages", manage, async (req, res) => {
  const p = parsePackage(req.body);
  const result = await exec(
    pool,
    `INSERT INTO wifi_packages (name,type,price,duration_hours,data_limit_gb,download_mbps,upload_mbps,device_limit,active)
    VALUES (?,?,?,?,?,?,?,?,?)`,
    Object.values(p),
  );
  ok(res, await row(pool, packageSQL + " WHERE id=?", [result.insertId]), 201);
});
router.put("/packages/:id", manage, async (req, res) => {
  const p = parsePackage(req.body),
    pid = id(req.params.id);
  const r = await exec(
    pool,
    `UPDATE wifi_packages SET name=?,type=?,price=?,duration_hours=?,data_limit_gb=?,download_mbps=?,upload_mbps=?,device_limit=?,active=? WHERE id=?`,
    [...Object.values(p), pid],
  );
  if (!r.affectedRows) return fail(404, "Package not found");
  ok(res, await row(pool, packageSQL + " WHERE id=?", [pid]));
});
router.delete("/packages/:id", manage, async (req, res) => {
  // Preserve historical package and billing records. Disable rather than delete a used plan.
  const r = await exec(pool, "UPDATE wifi_packages SET active=FALSE WHERE id=?", [
    id(req.params.id),
  ]);
  if (!r.affectedRows) return fail(404, "Package not found");
  ok(res, { disabled: true });
});
router.post("/checkout", bill, async (req, res) => {
  const b = object(req.body),
    customerId = id(b.customerId),
    packageId = id(b.packageId);
  const mode = choice(b.method, ["Cash", "M-Pesa", "Demo", "Daraja sandbox"] as const);
  if (
    mode === "Demo" &&
    (process.env.NODE_ENV === "production" || process.env.ENABLE_DEMO_PAYMENTS === "false")
  )
    return fail(403, "Demo payments are disabled");
  if (mode === "Daraja sandbox") {
    if (!(await snapshot()).darajaEnabled) return fail(503, "Daraja sandbox is not configured");
    const pkg = await row(pool, packageSQL + " WHERE id=?", [packageId]);
    if (!pkg || !Number.isInteger(Number(pkg.price)))
      return fail(400, "STK Push requires a whole KES amount");
    const p = await checkout(customerId, packageId, "M-Pesa", "daraja-sandbox");
    try {
      await initiateSandbox(p);
    } catch {
      return ok(
        res,
        {
          paymentId: p.paymentId,
          warning: "Sandbox request not verified. Check the Daraja portal before retrying.",
        },
        201,
      );
    }
    return ok(res, { paymentId: p.paymentId }, 201);
  }
  const p = await checkout(customerId, packageId, mode, mode === "Demo" ? "demo" : "manual");
  ok(res, { paymentId: p.paymentId }, 201);
});
router.post("/payments/:id/confirm", bill, async (req, res) => {
  const pid = id(req.params.id);
  const p = await row(pool, "SELECT method,provider,status FROM wifi_payments WHERE id=?", [pid]);
  if (!p) return fail(404, "Payment not found");
  if (p.provider === "daraja-sandbox") return fail(403, "Await verified sandbox callback");
  if (
    p.provider === "demo" &&
    (process.env.NODE_ENV === "production" || process.env.ENABLE_DEMO_PAYMENTS === "false")
  )
    return fail(403, "Demo payments are disabled");
  const b = object(req.body);
  if (b.confirmed !== true) return fail(400, "Explicit confirmation required");
  const ref =
    p.method === "M-Pesa"
      ? text(b.reference, 60).toUpperCase()
      : p.method === "Cash"
        ? "CASH-" + pid
        : "DEMO-" + pid;
  if (p.method === "M-Pesa" && !/^[A-Z0-9]{6,30}$/.test(ref))
    return fail(400, "Enter the externally verified M-Pesa receipt code");
  ok(res, await settle(pid, ref));
});
router.post("/payments/:id/fail", bill, async (req, res) => {
  await voidPayment(id(req.params.id));
  ok(res, { failed: true });
});
router.get("/payments/:id/provider-status", bill, async (req, res) => {
  const p = await row(pool, "SELECT provider,checkout_request_id FROM wifi_payments WHERE id=?", [
    id(req.params.id),
  ]);
  if (!p || p.provider !== "daraja-sandbox" || !p.checkout_request_id)
    return fail(404, "No provider checkout found");
  const data = await sandboxQuery(p.checkout_request_id);
  ok(res, {
    resultCode: data.ResultCode ?? null,
    resultDescription: data.ResultDesc ?? "Awaiting provider result",
  });
});
router.post("/vouchers/batch", bill, async (req, res) => {
  const b = object(req.body);
  ok(
    res,
    await createVouchers(
      id(b.packageId),
      number(b.quantity, 1, 500, true),
      number(b.validDays, 1, 365, true),
    ),
    201,
  );
});
router.post("/vouchers/:id/redeem", bill, async (req, res) => {
  ok(
    res,
    await redeemVoucher({ voucherId: text(req.params.id, 36) }, id(object(req.body).customerId)),
  );
});
router.post("/routers", manage, async (req, res) => {
  const b = object(req.body),
    ip = text(b.ipAddress, 45);
  if (!isIP(ip)) return fail(400, "Enter valid router IP address");
  const r = await exec(
    pool,
    "INSERT INTO wifi_routers (name,model,ip_address,location) VALUES (?,?,?,?)",
    [text(b.name, 120), text(b.model, 120), ip, text(b.location, 150)],
  );
  ok(res, { id: r.insertId }, 201);
});
router.patch("/routers/:id", manage, async (req, res) => {
  const r = await exec(pool, "UPDATE wifi_routers SET enabled=? WHERE id=?", [
    bool(object(req.body).enabled),
    id(req.params.id),
  ]);
  if (!r.affectedRows) return fail(404, "Router not found");
  ok(res, { saved: true });
});
router.get("/routers/:id/live", manage, async (req, res) =>
  ok(res, await routerStatus(id(req.params.id))),
);
router.delete("/routers/:id/sessions/:sessionId", manage, async (req, res) => {
  await disconnectRouterSession(id(req.params.id), text(req.params.sessionId, 30));
  ok(res, { disconnected: true });
});
router.put("/settings", manage, async (req, res) => {
  const b = object(req.body),
    business = object(b.business),
    network = object(b.network),
    notifications = object(b.notifications);
  const email = text(business.contactEmail, 255, false),
    contactPhone = text(business.contactPhone, 30, false);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, "Invalid contact email");
  const settings = {
    business: {
      businessName: text(business.businessName, 150),
      contactPhone,
      contactEmail: email,
      currency: choice(business.currency, ["KES"] as const),
      timezone: choice(business.timezone, ["Africa/Nairobi"] as const),
    },
    network: {
      defaultSessionMinutes: number(network.defaultSessionMinutes, 1, 43200, true),
      maxDevicesPerCustomer: number(network.maxDevicesPerCustomer, 1, 100, true),
      idleTimeoutMinutes: number(network.idleTimeoutMinutes, 1, 1440, true),
    },
    notifications: {
      paymentAlerts: bool(notifications.paymentAlerts),
      routerOfflineAlerts: bool(notifications.routerOfflineAlerts),
      expiryAlerts: bool(notifications.expiryAlerts),
    },
  };
  await exec(pool, "UPDATE wifi_settings SET settings_json=? WHERE id=1", [
    JSON.stringify(settings),
  ]);
  ok(res, settings);
});
export default router;
