import { pool } from "../config/db.js";
import { fail, exec, row, settle, voidPayment } from "./operations.js";

const base = "https://sandbox.safaricom.co.ke";
function config() {
  const {
    MPESA_MODE,
    MPESA_CONSUMER_KEY: key,
    MPESA_CONSUMER_SECRET: secret,
    MPESA_PASSKEY: passkey,
    MPESA_SHORTCODE: shortcode,
    MPESA_CALLBACK_URL: callback,
  } = process.env;
  if (MPESA_MODE !== "sandbox" || !key || !secret || !passkey || !shortcode || !callback)
    return fail(503, "Daraja sandbox is not configured");
  const url = new URL(callback);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash)
    return fail(503, "MPESA_CALLBACK_URL must be a public HTTPS base URL");
  if (!/^\d{5,7}$/.test(shortcode)) return fail(503, "Invalid sandbox shortcode");
  return { key, secret, passkey, shortcode, callback: url.href.replace(/\/$/, "") };
}
function timestamp() {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  })
    .formatToParts(new Date())
    .reduce((out, p) => ((out[p.type] = p.value), out), {} as Record<string, string>);
}
async function request(path: string, body: unknown) {
  const c = config();
  const auth = await fetch(base + "/oauth/v1/generate?grant_type=client_credentials", {
    headers: { Authorization: "Basic " + Buffer.from(c.key + ":" + c.secret).toString("base64") },
    signal: AbortSignal.timeout(15000),
  });
  if (!auth.ok) return fail(502, "Sandbox authorization failed");
  const token = (await auth.json()).access_token;
  if (typeof token !== "string") return fail(502, "Sandbox authorization failed");
  const response = await fetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok)
    return fail(502, "Sandbox request was not accepted; check the Daraja portal before retrying");
  return await response.json();
}
function credentials() {
  const { shortcode, passkey } = config();
  const t = timestamp();
  const stamp = t.year! + t.month! + t.day! + t.hour! + t.minute! + t.second!;
  return {
    BusinessShortCode: shortcode,
    Password: Buffer.from(shortcode + passkey + stamp).toString("base64"),
    Timestamp: stamp,
  };
}
export async function initiateSandbox(p: {
  paymentId: number;
  amount: number;
  phone: string;
  callbackToken: string | null;
}) {
  const c = config();
  if (!p.callbackToken || !Number.isInteger(p.amount))
    return fail(400, "Sandbox STK Push requires a whole KES amount");
  const mobile = "254" + p.phone.slice(1);
  const body = {
    ...credentials(),
    TransactionType: "CustomerPayBillOnline",
    Amount: p.amount,
    PartyA: mobile,
    PartyB: c.shortcode,
    PhoneNumber: mobile,
    CallBackURL: c.callback + "/api/provider/callback/" + p.callbackToken,
    AccountReference: "WIFI" + p.paymentId,
    TransactionDesc: "WiFiPro sandbox",
  };
  // Do not automatically retry an ambiguous request. It could generate a duplicate prompt.
  const result = await request("/mpesa/stkpush/v1/processrequest", body);
  if (String(result.ResponseCode) !== "0" || typeof result.CheckoutRequestID !== "string")
    return fail(502, "Sandbox did not accept checkout");
  await exec(
    pool,
    "UPDATE wifi_payments SET checkout_request_id=? WHERE id=? AND status='Pending'",
    [result.CheckoutRequestID, p.paymentId],
  );
  return { checkoutRequestId: result.CheckoutRequestID };
}
export async function sandboxQuery(checkoutRequestId: string) {
  return request("/mpesa/stkpushquery/v1/query", {
    ...credentials(),
    CheckoutRequestID: checkoutRequestId,
  });
}
export async function handleSandboxCallback(token: string, payload: unknown) {
  if (!/^[a-f0-9]{64}$/.test(token)) return fail(404, "Callback not found");
  const p = await row(
    pool,
    "SELECT * FROM wifi_payments WHERE callback_token=? AND provider='daraja-sandbox'",
    [token],
  );
  if (!p) return fail(404, "Callback not found");
  if (p.status !== "Pending") return;
  const cb = (
    payload as {
      Body?: {
        stkCallback?: {
          CheckoutRequestID?: unknown;
          ResultCode?: unknown;
          CallbackMetadata?: { Item?: { Name?: unknown; Value?: unknown }[] };
        };
      };
    }
  )?.Body?.stkCallback;
  if (!cb || !p.checkout_request_id || cb.CheckoutRequestID !== p.checkout_request_id)
    return fail(409, "Checkout mismatch");
  // Independent provider query guards against fabricated callback bodies.
  const query = await sandboxQuery(p.checkout_request_id);
  if (query.CheckoutRequestID && query.CheckoutRequestID !== p.checkout_request_id)
    return fail(409, "Checkout mismatch");
  if (String(query.ResultCode) !== String(cb.ResultCode))
    return fail(409, "Provider result not yet verified");
  if (String(cb.ResultCode) !== "0") {
    await voidPayment(p.id, "daraja-sandbox");
    return;
  }
  const items = Array.isArray(cb.CallbackMetadata?.Item) ? cb.CallbackMetadata.Item : [];
  const get = (name: string) => items.find((i) => i?.Name === name)?.Value;
  const receipt = get("MpesaReceiptNumber");
  if (
    Number(get("Amount")) !== Number(p.amount) ||
    String(get("PhoneNumber")) !== "254" + String(p.phone).slice(1) ||
    typeof receipt !== "string" ||
    !/^[A-Za-z0-9]{6,30}$/.test(receipt)
  )
    return fail(409, "Provider metadata mismatch");
  await settle(p.id, "SANDBOX-" + receipt, "daraja-sandbox");
}
