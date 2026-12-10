import { lazy, Suspense } from "react";

const RevenueChart = lazy(
  () => import("../components/dashboard/RevenueChart")
);
import RecentTransactions from "../components/dashboard/RecentTransactions";


import {
  Wallet,
  Users,
  Wifi,
  Package,
} from "lucide-react";

import StatCard from "../components/dashboard/StatCard";

const statistics = [
  {
    title: "Today's Revenue",
    value: "KES 18,450",
    icon: Wallet,
    change: 12.8,
    description: "vs yesterday",
  },
  {
    title: "Total Customers",
    value: "1,284",
    icon: Users,
    change: 8.4,
    description: "this month",
  },
  {
    title: "Online Users",
    value: "347",
    icon: Wifi,
    change: 5.2,
    description: "this week",
  },
  {
    title: "Active Packages",
    value: "942",
    icon: Package,
    change: 6.1,
    description: "this month",
  },
];


export default function Dashboard() {
  return (
    <div className="space-y-8">
      <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {statistics.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </section>

      <Suspense
  fallback={
    <div className="rounded-2xl bg-white p-6 text-gray-500">
      Loading revenue chart...
    </div>
  }
>
  <RevenueChart />
</Suspense>

      <RecentTransactions />
    </div>
  );
}

