
import type { Voucher } from "../types/voucher";

const tomorrow = new Date(
  Date.now() + 24 * 60 * 60 * 1000
).toISOString();

const yesterday = new Date(
  Date.now() - 24 * 60 * 60 * 1000
).toISOString();

export const initialVouchers: Voucher[] = [
  {
    id: "v1",
    code: "WIFI-A7K2M9",
    batchId: "BATCH-001",
    packageId: 2,
    createdAt: yesterday,
    expiresAt: tomorrow,
    redeemedAt: null,
    status: "Available",
  },
  {
    id: "v2",
    code: "WIFI-B4N8P3",
    batchId: "BATCH-001",
    packageId: 3,
    createdAt: yesterday,
    expiresAt: tomorrow,
    redeemedAt: yesterday,
    status: "Redeemed",
  },
  {
    id: "v3",
    code: "WIFI-C6R1T5",
    batchId: "BATCH-002",
    packageId: 1,
    createdAt: yesterday,
    expiresAt: yesterday,
    redeemedAt: null,
    status: "Expired",
  },
];
