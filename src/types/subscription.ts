
export type PaymentStatus =
  | "Pending"
  | "Paid"
  | "Failed";

export type SubscriptionStatus =
  | "Active"
  | "Expired"
  | "Pending"
  | "Failed";

export interface Subscription {
  id: number;
  customerId: number;
  packageId: number;
  paymentId?: number;
  purchasedAt: string;
  startsAt: string | null;
  expiresAt: string | null;
  paymentStatus: PaymentStatus;
  amount: number;
  durationHoursAtPurchase?: number;
}
