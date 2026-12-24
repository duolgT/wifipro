import { pool } from "../config/db.js";
import { fail, row } from "./operations.js";
// Only an operator-configured HTTPS host is reachable. No URL from a browser request is contacted.
export function routerConfigured(): boolean {
  return !!(
    process.env.ROUTEROS_URL &&
    process.env.ROUTEROS_USERNAME &&
    process.env.ROUTEROS_PASSWORD &&
    process.env.ROUTEROS_ROUTER_ID
  );
}
async function configuredRouter(id: number) {
  if (!routerConfigured() || Number(process.env.ROUTEROS_ROUTER_ID) !== id)
    return fail(503, "This router has no configured REST connection");
  const record = await row(pool, "SELECT id,enabled FROM wifi_routers WHERE id=?", [id]);
  if (!record?.enabled) return fail(409, "Router inventory is disabled");
  const url = new URL(process.env.ROUTEROS_URL!);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/"
  )
    return fail(503, "RouterOS URL must be an HTTPS origin");
  return url.origin;
}
async function call(id: number, path: string, method = "GET") {
  const origin = await configuredRouter(id);
  try {
    const response = await fetch(origin + "/rest" + path, {
      method,
      headers: {
        Authorization:
          "Basic " +
          Buffer.from(
            process.env.ROUTEROS_USERNAME! + ":" + process.env.ROUTEROS_PASSWORD!,
          ).toString("base64"),
      },
      signal: AbortSignal.timeout(7000),
      redirect: "error",
    });
    if (!response.ok) return fail(502, "RouterOS returned a non-success response");
    if (response.status === 204) return null;
    const content = await response.text();
    return content ? JSON.parse(content) : null;
  } catch {
    return fail(502, "RouterOS unavailable or TLS validation failed");
  }
}
export async function routerStatus(id: number) {
  const [resource, active] = await Promise.all([
    call(id, "/system/resource"),
    call(id, "/ip/hotspot/active"),
  ]);
  const r = Array.isArray(resource) ? resource[0] : resource;
  const sessions = Array.isArray(active) ? active : [];
  return {
    firmware: String(r?.version ?? "Unknown"),
    uptime: String(r?.uptime ?? "Unknown"),
    sessions: sessions
      .map((s: Record<string, unknown>) => ({
        id: String(s[".id"]),
        user: String(s.user ?? ""),
        address: String(s.address ?? ""),
        uptime: String(s.uptime ?? ""),
        dataMB: (Number(s["bytes-in"] ?? 0) + Number(s["bytes-out"] ?? 0)) / 1048576,
      }))
      .filter((s) => /^\*[0-9A-Fa-f]+$/.test(s.id)),
    canDisconnect: process.env.ROUTEROS_ALLOW_DISCONNECT === "true",
  };
}
export async function disconnectRouterSession(id: number, sessionId: string) {
  if (process.env.ROUTEROS_ALLOW_DISCONNECT !== "true")
    return fail(403, "Router disconnection is disabled");
  if (!/^\*[0-9A-Fa-f]+$/.test(sessionId)) return fail(400, "Invalid RouterOS session ID");
  const state = await routerStatus(id);
  if (!state.sessions.some((s) => s.id === sessionId)) return fail(404, "Session no longer active");
  await call(id, "/ip/hotspot/active/" + encodeURIComponent(sessionId), "DELETE");
}
