
export type SettingsTab =
  | "business"
  | "payments"
  | "network"
  | "notifications";

export interface BusinessSettings {
  businessName: string;
  contactPhone: string;
  contactEmail: string;
  currency: "KES";
  timezone: "Africa/Nairobi";
}

export interface NetworkSettings {
  defaultSessionMinutes: number;
  maxDevicesPerCustomer: number;
  idleTimeoutMinutes: number;
}

export interface NotificationSettings {
  paymentAlerts: boolean;
  routerOfflineAlerts: boolean;
  expiryAlerts: boolean;
}

export interface AppSettings {
  business: BusinessSettings;
  network: NetworkSettings;
  notifications: NotificationSettings;
}
