import { randomBytes, randomUUID } from "node:crypto";
import type { ExecuteValues } from "mysql2";
import type { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool } from "../config/db.js";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export const fail = (status: number, message: string): never => {
  throw new HttpError(status, message);
};
export function id(value: unknown): number {
  const n = typeof value === "string" && /^[1-9]\d*$/.test(value) ? Number(value) : value;
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < 1) return fail(400, "Invalid ID");
  return n;
}
export function text(value: unknown, max: number, required = true): string {
  if (typeof value !== "string" || value.trim().length > max || (required && !value.trim()))
    return fail(400, "Invalid text field");
  return value.trim();
}
export function number(value: unknown, min: number, max: number, integer = false): number {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < min ||
    value > max ||
    (integer && !Number.isInteger(value))
  )
    return fail(400, "Invalid numeric field");
  return value;
}
export function choice<T extends string>(value: unknown, allowed: readonly T[]): T {
  if (!allowed.includes(value as T)) return fail(400, "Invalid selection");
  return value as T;
}
export function bool(value: unknown): boolean {
  if (typeof value !== "boolean") return fail(400, "Invalid boolean field");
  return value;
}
export function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return fail(400, "Invalid request body");
  return value as Record<string, unknown>;
}
export function phone(value: unknown): string {
  const number = text(value, 20)
    .replace(/^\+254/, "0")
    .replace(/^254/, "0");
  if (!/^0[17]\d{8}$/.test(number)) return fail(400, "Enter a valid Kenyan mobile number");
  return number;
}
export async function tx<T>(fn: (conn: PoolConnection) => Promise<T>) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const out = await fn(conn);
    await conn.commit();
    return out;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}
export type Db = PoolConnection | typeof pool;
export async function rows(
  db: Db,
  sql: string,
  params: ExecuteValues[] = [],
): Promise<RowDataPacket[]> {
  const [rows] = await db.execute<RowDataPacket[]>(sql, params);
  return rows;
}
export async function row(db: Db, sql: string, params: ExecuteValues[] = []) {
  return (await rows(db, sql, params))[0];
}
export async function exec(db: Db, sql: string, params: ExecuteValues[] = []) {
  return (await db.execute<ResultSetHeader>(sql, params))[0];
}
export function parsePackage(body: unknown) {
  const b = object(body);
  const price = number(b.price, 1, 250000);
  if (Math.round(price * 100) / 100 !== price)
    fail(400, "Price may have at most two decimal places");
  return {
    name: text(b.name, 150),
    type: choice(b.type, ["Time", "Data", "Subscription"] as const),
    price,
    durationHours: number(b.durationHours, 1, 8760, true),
    dataLimitGB: b.dataLimitGB === null ? null : number(b.dataLimitGB, 0.01, 100000),
    downloadMbps: number(b.downloadMbps, 0.01, 100000),
    uploadMbps: number(b.uploadMbps, 0.01, 100000),
    deviceLimit: number(b.deviceLimit, 1, 100, true),
    active: bool(b.active),
  };
}
export const packageSQL =
  "SELECT id,name,type,price,duration_hours durationHours,data_limit_gb dataLimitGB,download_mbps downloadMbps,upload_mbps uploadMbps,device_limit deviceLimit,active FROM wifi_packages";
export const paymentSQL =
  "SELECT id,customer_id customerId,package_id packageId,amount,phone,method,provider,status,reference,created_at createdAt,confirmed_at confirmedAt FROM wifi_payments";
export const subscriptionSQL =
  "SELECT id,customer_id customerId,package_id packageId,payment_id paymentId,purchased_at purchasedAt,starts_at startsAt,expires_at expiresAt,payment_status paymentStatus,amount,duration_hours durationHoursAtPurchase FROM wifi_subscriptions";
export const voucherSQL =
  "SELECT id,code,batch_id batchId,package_id packageId,created_at createdAt,expires_at expiresAt,redeemed_at redeemedAt, CASE WHEN redeemed_at IS NOT NULL THEN 'Redeemed' WHEN expires_at<=UTC_TIMESTAMP(3) THEN 'Expired' ELSE 'Available' END status FROM wifi_vouchers";
export async function snapshot() {
  const [packages, payments, subscriptions, vouchers, routers, settings] = await Promise.all([
    rows(pool, packageSQL + " ORDER BY id"),
    rows(pool, paymentSQL + " ORDER BY id DESC"),
    rows(pool, subscriptionSQL + " ORDER BY id DESC"),
    rows(pool, voucherSQL + " ORDER BY created_at DESC"),
    rows(
      pool,
      "SELECT id,name,model,ip_address ipAddress,location,enabled,created_at lastSeen FROM wifi_routers ORDER BY id DESC",
    ),
    row(pool, "SELECT settings_json FROM wifi_settings WHERE id=1"),
  ]);
  return {
    packages: packages.map((r) => ({ ...r, active: !!r.active })),
    payments,
    subscriptions,
    vouchers,
    routers: routers.map((r) => ({
      ...r,
      enabled: !!r.enabled,
      status: "Offline",
      connectedUsers: 0,
      firmware: "Unverified",
    })),
    sessions: [],
    settings:
      typeof settings?.settings_json === "string"
        ? JSON.parse(settings.settings_json)
        : settings?.settings_json,
    demoEnabled:
      process.env.NODE_ENV !== "production" && process.env.ENABLE_DEMO_PAYMENTS !== "false",
    darajaEnabled:
      process.env.MPESA_MODE === "sandbox" &&
      !!process.env.MPESA_CONSUMER_KEY &&
      !!process.env.MPESA_CONSUMER_SECRET &&
      !!process.env.MPESA_PASSKEY &&
      !!process.env.MPESA_SHORTCODE &&
      !!process.env.MPESA_CALLBACK_URL,
  };
}
export async function checkout(
  customerId: number,
  packageId: number,
  method: "Cash" | "M-Pesa" | "Demo",
  provider: string = "manual",
) {
  return tx(async (conn) => {
    const customer = await row(
      conn,
      "SELECT id,phone,status FROM customers WHERE id=? FOR UPDATE",
      [customerId],
    );
    if (!customer || customer.status === "Suspended") return fail(400, "Customer is not available");
    const pkg = await row(conn, packageSQL + " WHERE id=? FOR UPDATE", [packageId]);
    if (!pkg || !pkg.active) return fail(400, "Package is not available");
    const callbackToken = provider === "daraja-sandbox" ? randomBytes(32).toString("hex") : null;
    const payment = await exec(
      conn,
      `INSERT INTO wifi_payments (customer_id,package_id,amount,phone,method,provider,callback_token)
      VALUES (?,?,?,?,?,?,?)`,
      [customerId, packageId, pkg.price, customer.phone, method, provider, callbackToken],
    );
    await exec(
      conn,
      `INSERT INTO wifi_subscriptions (customer_id,package_id,payment_id,amount,duration_hours)
      VALUES (?,?,?,?,?)`,
      [customerId, packageId, payment.insertId, pkg.price, pkg.durationHours],
    );
    return {
      paymentId: payment.insertId,
      amount: Number(pkg.price),
      phone: String(customer.phone),
      callbackToken,
    };
  });
}
export async function settle(paymentId: number, reference: string, expectedProvider?: string) {
  return tx(async (conn) => {
    const p = await row(conn, "SELECT * FROM wifi_payments WHERE id=? FOR UPDATE", [paymentId]);
    if (!p) return fail(404, "Payment not found");
    if (expectedProvider && p.provider !== expectedProvider)
      return fail(403, "Payment provider mismatch");
    if (!expectedProvider && p.provider === "daraja-sandbox")
      return fail(403, "Daraja payments require provider verification");
    if (p.status === "Success") {
      if (p.reference !== reference)
        return fail(409, "Payment already confirmed with another reference");
      return { alreadyConfirmed: true };
    }
    if (p.status !== "Pending") return fail(409, "Payment is not pending");
    const sub = await row(conn, "SELECT * FROM wifi_subscriptions WHERE payment_id=? FOR UPDATE", [
      paymentId,
    ]);
    if (!sub) return fail(409, "Linked subscription is missing");
    const customer = await row(conn, "SELECT id,status FROM customers WHERE id=? FOR UPDATE", [
      p.customer_id,
    ]);
    if (!customer || customer.status === "Suspended")
      return fail(409, "Customer is suspended or missing; resolve before activation");
    const now = new Date();
    const latest = await row(
      conn,
      "SELECT MAX(expires_at) latest FROM wifi_subscriptions WHERE customer_id=? AND payment_status='Paid'",
      [p.customer_id],
    );
    const last = latest?.latest ? new Date(latest.latest).getTime() : 0;
    const starts = new Date(Math.max(now.getTime(), last));
    const expires = new Date(starts.getTime() + Number(sub.duration_hours) * 3600000);
    await exec(
      conn,
      "UPDATE wifi_payments SET status='Success',reference=?,confirmed_at=? WHERE id=?",
      [reference, now, paymentId],
    );
    await exec(
      conn,
      "UPDATE wifi_subscriptions SET payment_status='Paid',starts_at=?,expires_at=? WHERE id=?",
      [starts, expires, sub.id],
    );
    await exec(conn, "UPDATE customers SET status='Active' WHERE id=?", [p.customer_id]);
    return { alreadyConfirmed: false };
  });
}
export async function voidPayment(paymentId: number, expectedProvider?: string) {
  return tx(async (c) => {
    const p = await row(c, "SELECT status,provider FROM wifi_payments WHERE id=? FOR UPDATE", [
      paymentId,
    ]);
    if (!p) return fail(404, "Payment not found");
    if (expectedProvider ? p.provider !== expectedProvider : p.provider === "daraja-sandbox")
      return fail(403, "Payment provider mismatch");
    if (p.status === "Failed") return;
    if (p.status !== "Pending") return fail(409, "Only pending payments can be marked failed");
    await exec(c, "UPDATE wifi_payments SET status='Failed' WHERE id=?", [paymentId]);
    await exec(c, "UPDATE wifi_subscriptions SET payment_status='Failed' WHERE payment_id=?", [
      paymentId,
    ]);
  });
}
export async function createVouchers(packageId: number, quantity: number, days: number) {
  return tx(async (conn) => {
    const pkg = await row(conn, packageSQL + " WHERE id=? FOR UPDATE", [packageId]);
    if (!pkg || !pkg.active) return fail(400, "Select an active package");
    const batch = "BATCH-" + randomUUID();
    const expires = new Date(Date.now() + days * 86400000);
    for (let i = 0; i < quantity; i++)
      await exec(
        conn,
        `INSERT INTO wifi_vouchers
      (id,code,batch_id,package_id,duration_hours,expires_at) VALUES (?,?,?,?,?,?)`,
        [
          randomUUID(),
          "WIFI-" + randomBytes(10).toString("hex").toUpperCase(),
          batch,
          packageId,
          pkg.durationHours,
          expires,
        ],
      );
    return { batchId: batch, quantity };
  });
}
export async function redeemVoucher(
  selector: { voucherId?: string; code?: string },
  customerId?: number,
  customerInfo?: { name: string; phone: string },
) {
  return tx(async (conn) => {
    const v = selector.voucherId
      ? await row(conn, "SELECT * FROM wifi_vouchers WHERE id=? FOR UPDATE", [selector.voucherId])
      : await row(conn, "SELECT * FROM wifi_vouchers WHERE code=? FOR UPDATE", [
          selector.code ?? null,
        ]);
    if (!v || v.redeemed_at || new Date(v.expires_at).getTime() <= Date.now())
      return fail(409, "Voucher is invalid, expired or already redeemed");
    let c;
    if (customerId)
      c = await row(conn, "SELECT id,status FROM customers WHERE id=? FOR UPDATE", [customerId]);
    else if (customerInfo) {
      await exec(
        conn,
        "INSERT INTO customers (full_name,phone,status) VALUES (?,?,'Expired') ON DUPLICATE KEY UPDATE id=id",
        [customerInfo.name, customerInfo.phone],
      );
      c = await row(conn, "SELECT id,status FROM customers WHERE phone=? FOR UPDATE", [
        customerInfo.phone,
      ]);
    }
    if (!c || c.status === "Suspended") return fail(400, "Customer is not eligible");
    const now = new Date();
    const latest = await row(
      conn,
      "SELECT MAX(expires_at) latest FROM wifi_subscriptions WHERE customer_id=? AND payment_status='Paid'",
      [c.id],
    );
    const starts = new Date(
      Math.max(now.getTime(), latest?.latest ? new Date(latest.latest).getTime() : 0),
    );
    const expires = new Date(starts.getTime() + Number(v.duration_hours) * 3600000);
    const sub = await exec(
      conn,
      `INSERT INTO wifi_subscriptions
      (customer_id,package_id,amount,duration_hours,starts_at,expires_at,payment_status)
      VALUES (?,?,0,?,?,?,'Paid')`,
      [c.id, v.package_id, v.duration_hours, starts, expires],
    );
    await exec(
      conn,
      "UPDATE wifi_vouchers SET redeemed_at=?,redeemed_by=?,subscription_id=? WHERE id=?",
      [now, c.id, sub.insertId, v.id],
    );
    await exec(conn, "UPDATE customers SET status='Active' WHERE id=?", [c.id]);
    return { startsAt: starts.toISOString(), expiresAt: expires.toISOString() };
  });
}
