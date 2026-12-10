
export type VoucherStatus =
  | "Available"
  | "Redeemed"
  | "Expired";

export interface Voucher {
  id: string;
  code: string;
  batchId: string;
  packageId: number;
  createdAt: string;
  expiresAt: string;
  redeemedAt: string | null;
  status: VoucherStatus;
}
