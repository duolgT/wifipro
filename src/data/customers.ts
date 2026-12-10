
import type { Customer } from "../types/customer";

export const customers: Customer[] = [
  {
    id: 1,
    name: "John Otieno",
    phone: "0712345345",
    packageName: "24 Hours",
    status: "Active",
    expiresAt: "2026-11-23",
  },
  {
    id: 2,
    name: "Mary Achieng",
    phone: "0798312312",
    packageName: "7 Days",
    status: "Active",
    expiresAt: "2026-11-27",
  },
  {
    id: 3,
    name: "Peter Kamau",
    phone: "0701899899",
    packageName: "1 Hour",
    status: "Expired",
    expiresAt: "2026-11-19",
  },
  {
    id: 4,
    name: "Amina Yusuf",
    phone: "0722066066",
    packageName: "30 Days",
    status: "Active",
    expiresAt: "2026-12-04",
  },
  {
    id: 5,
    name: "James Mwangi",
    phone: "0740418418",
    packageName: "24 Hours",
    status: "Suspended",
    expiresAt: "2026-11-25",
  },
];
