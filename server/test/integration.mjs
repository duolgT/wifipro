import assert from "node:assert/strict";
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";

const database = "wifipro_test_" + randomBytes(6).toString("hex");
const port = Number(process.env.TEST_API_PORT ?? 15988);
const password = process.env.TEST_DB_PASSWORD;
if (!password)
  throw new Error(
    "Set TEST_DB_PASSWORD for a disposable local database server; no real credentials are read from .env",
  );
const db = {
  host: process.env.TEST_DB_HOST ?? "127.0.0.1",
  port: Number(process.env.TEST_DB_PORT ?? 3306),
  user: process.env.TEST_DB_USER ?? "root",
  password,
};
const conn = await mysql.createConnection(db);
let api,
  cookie = "",
  supportCookie = "";
const base = "http://127.0.0.1:" + port;
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
async function req(path, status, method = "GET", body, auth = cookie, headers = {}) {
  const r = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...(auth ? { Cookie: auth } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await r.json();
  assert.equal(r.status, status, `${method} ${path}: ${JSON.stringify(data)}`);
  return { data: data.data, raw: data, response: r };
}
async function start() {
  api = spawn(process.execPath, ["dist/index.js"], {
    env: {
      ...process.env,
      PORT: String(port),
      HOST: "127.0.0.1",
      CLIENT_URL: base,
      NODE_ENV: "development",
      DB_HOST: db.host,
      DB_PORT: String(db.port),
      DB_USER: db.user,
      DB_PASSWORD: db.password,
      DB_NAME: database,
      JWT_SECRET: randomBytes(40).toString("hex"),
      MPESA_MODE: "disabled",
      ENABLE_DEMO_PAYMENTS: "true",
    },
    stdio: "inherit",
  });
  for (let i = 0; i < 100; i++) {
    if (api.exitCode !== null) throw new Error("API process stopped");
    try {
      const r = await fetch(base + "/api/health/db");
      if (r.ok) return;
    } catch {}
    await delay(150);
  }
  throw new Error("API startup timed out");
}
async function stop() {
  if (api && api.exitCode === null) {
    api.kill();
    await new Promise((r) => api.once("exit", r));
  }
}
try {
  await conn.query("CREATE DATABASE `" + database + "`");
  await start();
  const hash = await bcrypt.hash("DisposableTestPassword1!", 10);
  await conn.query(
    `INSERT INTO \`${database}\`.admin_users (full_name,email,password_hash,role) VALUES ('Test Owner','owner@example.test',?,'Owner'),('Test Support','support@example.test',?,'Support')`,
    [hash, hash],
  );
  await req("/api/operations/snapshot", 401, "GET", undefined, "");
  const login = await req(
    "/api/auth/login",
    200,
    "POST",
    { email: "owner@example.test", password: "DisposableTestPassword1!" },
    "",
  );
  cookie = login.response.headers.get("set-cookie").split(";")[0];
  const support = await req(
    "/api/auth/login",
    200,
    "POST",
    { email: "support@example.test", password: "DisposableTestPassword1!" },
    "",
  );
  supportCookie = support.response.headers.get("set-cookie").split(";")[0];
  await req("/api/auth/me", 200);
  await req(
    "/api/customers",
    403,
    "POST",
    { full_name: "Bad", phone: "0712345678" },
    supportCookie,
  );
  await req("/api/customers", 403, "POST", { full_name: "Bad", phone: "0712345678" }, cookie, {
    Origin: "https://untrusted.example",
  });
  const c = (
    await req("/api/customers", 201, "POST", { full_name: "Test Customer", phone: "0712345678" })
  ).data;
  await req("/api/customers", 409, "POST", { full_name: "Duplicate", phone: "0712345678" });
  const pkgBody = {
    name: "Test package",
    type: "Time",
    price: 50,
    durationHours: 2,
    dataLimitGB: null,
    downloadMbps: 10,
    uploadMbps: 5,
    deviceLimit: 1,
    active: true,
  };
  await req("/api/operations/packages", 403, "POST", pkgBody, supportCookie);
  await req("/api/operations/packages", 400, "POST", { ...pkgBody, price: 0 });
  const pkg = (await req("/api/operations/packages", 201, "POST", pkgBody)).data;
  await req("/api/operations/packages", 409, "POST", pkgBody);
  await req("/api/portal/packages", 200, "GET", undefined, "");
  const checkout = async (method) =>
    (
      await req("/api/operations/checkout", 201, "POST", {
        customerId: c.id,
        packageId: pkg.id,
        method,
      })
    ).data.paymentId;
  const pid = await checkout("Cash");
  await req("/api/operations/payments/" + pid + "/confirm", 400, "POST", { confirmed: false });
  await req("/api/operations/payments/" + pid + "/confirm", 200, "POST", { confirmed: true });
  await req("/api/operations/payments/" + pid + "/confirm", 200, "POST", { confirmed: true });
  await req("/api/operations/payments/" + pid + "/fail", 409, "POST", {});
  const p2 = await checkout("M-Pesa");
  await req("/api/operations/payments/" + p2 + "/confirm", 400, "POST", {
    confirmed: true,
    reference: "",
  });
  await req("/api/operations/payments/" + p2 + "/confirm", 200, "POST", {
    confirmed: true,
    reference: "TESTREF1",
  });
  const p3 = await checkout("M-Pesa");
  await req("/api/operations/payments/" + p3 + "/confirm", 409, "POST", {
    confirmed: true,
    reference: "TESTREF1",
  });
  await req("/api/operations/payments/" + p3 + "/fail", 200, "POST", {});
  const demo = await checkout("Demo");
  await req("/api/operations/payments/" + demo + "/confirm", 200, "POST", { confirmed: true });
  await req("/api/operations/checkout", 503, "POST", {
    customerId: c.id,
    packageId: pkg.id,
    method: "Daraja sandbox",
  });
  await req("/api/operations/vouchers/batch", 201, "POST", {
    packageId: pkg.id,
    quantity: 2,
    validDays: 7,
  });
  let snap = (await req("/api/operations/snapshot", 200)).data;
  assert.equal(snap.vouchers.length, 2);
  assert.equal((await req("/api/operations/snapshot", 200, "GET", undefined, supportCookie)).data.vouchers[0].code, "[restricted]");
  assert.equal(snap.payments.filter((p) => p.status === "Success").length, 3);
  assert.equal(snap.subscriptions.filter((s) => s.paymentStatus === "Paid").length, 3);
  const first = snap.subscriptions.find((s) => s.paymentId === pid),
    second = snap.subscriptions.find((s) => s.paymentId === p2);
  assert.equal(first.expiresAt, second.startsAt, "Renewal extends the previous paid period");
  const voucher = snap.vouchers[0],
    other = snap.vouchers[1];
  await req("/api/operations/vouchers/" + voucher.id + "/redeem", 200, "POST", {
    customerId: c.id,
  });
  await req("/api/operations/vouchers/" + voucher.id + "/redeem", 409, "POST", {
    customerId: c.id,
  });
  await req(
    "/api/portal/redeem",
    200,
    "POST",
    { name: "Portal Customer", phone: "0712345679", code: other.code },
    "",
  );
  await req(
    "/api/portal/redeem",
    409,
    "POST",
    { name: "Portal Customer", phone: "0712345679", code: other.code },
    "",
  );
  await req("/api/operations/routers", 400, "POST", {
    name: "Test",
    model: "Router",
    ipAddress: "bad",
    location: "Office",
  });
  const router = (
    await req("/api/operations/routers", 201, "POST", {
      name: "Test",
      model: "Router",
      ipAddress: "192.0.2.1",
      location: "Office",
    })
  ).data;
  await req("/api/operations/routers/" + router.id + "/live", 503);
  await req("/api/operations/routers/" + router.id, 200, "PATCH", { enabled: false });
  snap = (await req("/api/operations/snapshot", 200)).data;
  await req("/api/operations/settings", 200, "PUT", {
    ...snap.settings,
    business: { ...snap.settings.business, businessName: "Integration Test WiFi" },
  });
  await req("/api/customers/" + c.id, 409, "DELETE");
  await req("/api/operations/packages/" + pkg.id, 200, "DELETE");
  await req("/api/operations/checkout", 400, "POST", {
    customerId: c.id,
    packageId: pkg.id,
    method: "Cash",
  });
  snap = (await req("/api/operations/snapshot", 200)).data;
  assert.equal(snap.settings.business.businessName, "Integration Test WiFi");
  assert.equal(snap.vouchers.filter((v) => v.status === "Redeemed").length, 2);
  assert.equal(snap.routers[0].enabled, false);
  assert.equal(snap.packages[0].active, false);
  await req("/api/auth/logout", 200, "POST", {});
  await stop();
  await start(); // prove DB state survives server restart
  cookie = (
    await req(
      "/api/auth/login",
      200,
      "POST",
      { email: "owner@example.test", password: "DisposableTestPassword1!" },
      "",
    )
  ).response.headers
    .get("set-cookie")
    .split(";")[0];
  snap = (await req("/api/operations/snapshot", 200)).data;
  assert.equal(snap.settings.business.businessName, "Integration Test WiFi");
  assert.equal(snap.payments.length, 4);
  assert.equal(snap.vouchers.filter((v) => v.status === "Redeemed").length, 2);
  assert.equal(snap.subscriptions.filter((s) => s.paymentStatus === "Paid").length, 5);
  console.log(
    "PASS: auth/RBAC/CSRF, customer CRUD, packages, idempotent confirmations, renewal scheduling, failed payments, one-use voucher portal, router inventory, settings and persistence.",
  );
} finally {
  await stop();
  await conn.query("DROP DATABASE IF EXISTS `" + database + "`");
  await conn.end();
}
