




export interface RevenueRecord {
  day: string;
  revenue: number;
}

export interface Transaction {
  id: string;
  customer: string;
  phone: string;
  package: string;
  amount: number;
  status: "Success" | "Pending" | "Failed";
}

export const revenueData: RevenueRecord[] = [
  { day: "Mon", revenue: 12000 },
  { day: "Tue", revenue: 15500 },
  { day: "Wed", revenue: 13800 },
  { day: "Thu", revenue: 20500 },
  { day: "Fri", revenue: 17200 },
  { day: "Sat", revenue: 22450 },
  { day: "Sun", revenue: 16800 },
];

export const recentTransactions: Transaction[] = [
  {
    id: "TQK83L2A",
    customer: "John Otieno",
    phone: "0712****45",
    package: "24 Hours",
    amount: 50,
    status: "Success",
  },
  {
    id: "TQK83L8B",
    customer: "Mary Achieng",
    phone: "0798****12",
    package: "7 Days",
    amount: 300,
    status: "Success",
  },
  {
    id: "TQK83L9D",
    customer: "Peter Kamau",
    phone: "0701****89",
    package: "1 Hour",
    amount: 20,
    status: "Pending",
  },
  {
    id: "TQK83L1K",
    customer: "Amina Yusuf",
    phone: "0722****66",
    package: "30 Days",
    amount: 1200,
    status: "Failed",
  },
];
