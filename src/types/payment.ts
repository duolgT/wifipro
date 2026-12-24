export type PaymentStatus = "Pending" | "Success" | "Failed";

export type PaymentMethod = "M-Pesa" | "Cash" | "Demo";

export interface Payment {
  id: number;
  customerId: number;
  packageId: number;
  amount: number;
  phone: string;
  method: PaymentMethod;
  status: PaymentStatus;
  reference: string | null;
  createdAt: string;
  confirmedAt?: string | null;
  provider?: string;
}
