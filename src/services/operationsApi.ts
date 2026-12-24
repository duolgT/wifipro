import { apiRequest } from "./apiClient";
import type { WifiPackage } from "../types/package";
import type { Payment, PaymentMethod } from "../types/payment";
import type { Subscription } from "../types/subscription";
import type { Voucher } from "../types/voucher";
import type { AppSettings } from "../types/settings";
import type { NetworkRouter, NetworkSession } from "../types/network";
export type CheckoutMethod = PaymentMethod | "Daraja sandbox";
export interface RouterLive {
  firmware: string;
  uptime: string;
  canDisconnect: boolean;
  sessions: { id: string; user: string; address: string; uptime: string; dataMB: number }[];
}
export interface Snapshot {
  packages: WifiPackage[];
  payments: Payment[];
  subscriptions: Subscription[];
  vouchers: Voucher[];
  routers: NetworkRouter[];
  sessions: NetworkSession[];
  settings: AppSettings;
  demoEnabled: boolean;
  darajaEnabled: boolean;
}
async function request<T>(path: string, method = "GET", data?: unknown) {
  const r = await apiRequest<{ success: boolean; data: T }>("/api/operations" + path, {
    method,
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  return r.data;
}
export const operationsApi = {
  snapshot: () => request<Snapshot>("/snapshot"),
  savePackage: (data: Omit<WifiPackage, "id">, id?: number) =>
    request<WifiPackage>(id ? "/packages/" + id : "/packages", id ? "PUT" : "POST", data),
  disablePackage: (id: number) => request("/packages/" + id, "DELETE"),
  checkout: (customerId: number, packageId: number, method: CheckoutMethod) =>
    request<{ paymentId: number; warning?: string }>("/checkout", "POST", {
      customerId,
      packageId,
      method,
    }),
  confirm: (id: number, reference?: string) =>
    request("/payments/" + id + "/confirm", "POST", { confirmed: true, reference }),
  fail: (id: number) => request("/payments/" + id + "/fail", "POST", {}),
  providerStatus: (id: number) =>
    request<{ resultDescription: string }>("/payments/" + id + "/provider-status"),
  batch: (packageId: number, quantity: number, validDays: number) =>
    request("/vouchers/batch", "POST", { packageId, quantity, validDays }),
  redeem: (id: string, customerId: number) =>
    request("/vouchers/" + encodeURIComponent(id) + "/redeem", "POST", { customerId }),
  router: (data: { name: string; model: string; ipAddress: string; location: string }) =>
    request("/routers", "POST", data),
  toggleRouter: (id: number, enabled: boolean) => request("/routers/" + id, "PATCH", { enabled }),
  routerLive: (id: number) => request<RouterLive>("/routers/" + id + "/live"),
  disconnect: (id: number, sessionId: string) =>
    request("/routers/" + id + "/sessions/" + encodeURIComponent(sessionId), "DELETE"),
  settings: (data: AppSettings) => request<AppSettings>("/settings", "PUT", data),
};
export const isRealPayment = (p: Payment) => p.method !== "Demo" && p.provider !== "daraja-sandbox";
export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Unable to complete request";
