import { create } from "zustand";
import { customerApi } from "../services/customerApi";
import {
  operationsApi,
  type Snapshot,
  type CheckoutMethod,
  errorText,
} from "../services/operationsApi";
import type { Customer } from "../types/customer";
import type { WifiPackage } from "../types/package";
import type { AppSettings } from "../types/settings";

export const initialSettings: AppSettings = {
  business: {
    businessName: "WiFiPro Hotspot",
    contactPhone: "",
    contactEmail: "",
    currency: "KES",
    timezone: "Africa/Nairobi",
  },
  network: { defaultSessionMinutes: 60, maxDevicesPerCustomer: 2, idleTimeoutMinutes: 15 },
  notifications: { paymentAlerts: true, routerOfflineAlerts: true, expiryAlerts: false },
};
const initial: Snapshot = {
  packages: [],
  payments: [],
  subscriptions: [],
  vouchers: [],
  routers: [],
  sessions: [],
  settings: initialSettings,
  demoEnabled: false,
  darajaEnabled: false,
};
interface Store extends Snapshot {
  customers: Customer[];
  customersLoading: boolean;
  customersError: string | null;
  ready: boolean;
  fetchCustomers: () => Promise<void>;
  reset: () => void;
  savePackage: (data: Omit<WifiPackage, "id">, id?: number) => Promise<void>;
  disablePackage: (id: number) => Promise<void>;
  createCheckout: (
    customerId: number,
    packageId: number,
    method: CheckoutMethod,
  ) => Promise<{ paymentId: number; warning?: string }>;
  confirmPayment: (id: number, reference?: string) => Promise<void>;
}
let generation = 0;
export const useWiFiProStore = create<Store>()((set, get) => ({
  ...initial,
  customers: [],
  customersLoading: false,
  customersError: null,
  ready: false,
  reset: () => {
    generation++;
    set({ ...initial, customers: [], ready: false, customersError: null, customersLoading: false });
  },
  fetchCustomers: async () => {
    const requestGeneration = generation;
    set({ customersLoading: true, customersError: null });
    try {
      const [data, apiCustomers] = await Promise.all([
        operationsApi.snapshot(),
        customerApi.getAll(),
      ]);
      if (requestGeneration !== generation) return;
      const now = Date.now();
      const customers: Customer[] = apiCustomers.map((c) => {
        const paid = data.subscriptions
          .filter(
            (s) =>
              s.customerId === c.id &&
              s.paymentStatus === "Paid" &&
              s.expiresAt &&
              new Date(s.expiresAt).getTime() > now,
          )
          .sort(
            (a, b) => new Date(a.startsAt ?? 0).getTime() - new Date(b.startsAt ?? 0).getTime(),
          );
        const current = paid.find((s) => s.startsAt && new Date(s.startsAt).getTime() <= now);
        const latest = paid.at(-1);
        return {
          id: c.id,
          name: c.full_name,
          phone: c.phone,
          status: c.status === "Suspended" ? "Suspended" : current ? "Active" : "Expired",
          packageName:
            data.packages.find((p) => p.id === (current ?? latest)?.packageId)?.name ??
            "Not assigned",
          expiresAt: latest?.expiresAt ?? "",
        };
      });
      set({ ...data, customers, customersLoading: false, customersError: null, ready: true });
    } catch (error) {
      if (requestGeneration === generation)
        set({ customersLoading: false, customersError: errorText(error) });
      throw error;
    }
  },
  savePackage: async (data, id) => {
    await operationsApi.savePackage(data, id);
    await get().fetchCustomers();
  },
  disablePackage: async (id) => {
    await operationsApi.disablePackage(id);
    await get().fetchCustomers();
  },
  createCheckout: async (customerId, packageId, method) => {
    const result = await operationsApi.checkout(customerId, packageId, method);
    await get().fetchCustomers();
    return result;
  },
  confirmPayment: async (id, reference) => {
    await operationsApi.confirm(id, reference);
    await get().fetchCustomers();
  },
}));
