
import type { Subscription } from "../types/subscription";

function hoursAgo(hours: number): string {
  return new Date(
    Date.now() - hours * 60 * 60 * 1000
  ).toISOString();
}

function hoursAfter(date: string, hours: number): string {
  return new Date(
    new Date(date).getTime() + hours * 60 * 60 * 1000
  ).toISOString();
}

const johnStart = hoursAgo(5);
const maryStart = hoursAgo(24);
const peterStart = hoursAgo(3);

export const initialSubscriptions: Subscription[] = [
  {
    id: 1,
    customerId: 1,
    packageId: 2,
    purchasedAt: johnStart,
    startsAt: johnStart,
    expiresAt: hoursAfter(johnStart, 24),
    paymentStatus: "Paid",
    amount: 50,
  },
  {
    id: 2,
    customerId: 2,
    packageId: 3,
    purchasedAt: maryStart,
    startsAt: maryStart,
    expiresAt: hoursAfter(maryStart, 168),
    paymentStatus: "Paid",
    amount: 300,
  },
  {
    id: 3,
    customerId: 3,
    packageId: 1,
    purchasedAt: peterStart,
    startsAt: peterStart,
    expiresAt: hoursAfter(peterStart, 1),
    paymentStatus: "Paid",
    amount: 20,
  },
  {
    id: 4,
    customerId: 4,
    packageId: 4,
    purchasedAt: new Date().toISOString(),
    startsAt: null,
    expiresAt: null,
    paymentStatus: "Pending",
    amount: 1200,
  },
];
